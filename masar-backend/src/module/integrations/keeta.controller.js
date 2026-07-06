import { sequelize } from "../../../database/config/database.js";
import { DelegateLocation, DeliveryOrder, OrderStatusLog, Role, User } from "../../../database/models/index.js";
import { logActivity } from "../../services/audit.service.js";
import { notifyUser } from "../../services/notification.service.js";
import { AppError } from "../../utils/appError.js";

const userPreviewAttributes = ["id", "name", "email", "phone", "profileImage"];
const trackableRoleSlugs = new Set(["representative"]);

const normalizeNullableText = (value) => (value === "" ? null : value);
const toRadians = (value) => (Number(value) * Math.PI) / 180;

const haversineDistanceKm = (fromLat, fromLng, toLat, toLng) => {
  const earthRadiusKm = 6371;
  const latDelta = toRadians(toLat - fromLat);
  const lngDelta = toRadians(toLng - fromLng);
  const a =
    Math.sin(latDelta / 2) * Math.sin(latDelta / 2) +
    Math.cos(toRadians(fromLat)) * Math.cos(toRadians(toLat)) * Math.sin(lngDelta / 2) * Math.sin(lngDelta / 2);

  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const getKeetaOrderId = (body) => String(body.keetaOrderId ?? body.orderId ?? body.id ?? "").trim();

const getPoint = (body, key) => {
  const nestedPoint = body[key] || {};
  const address = body[`${key}Address`] ?? nestedPoint.address;
  const lat = body[`${key}Lat`] ?? nestedPoint.lat ?? nestedPoint.latitude;
  const lng = body[`${key}Lng`] ?? nestedPoint.lng ?? nestedPoint.longitude;

  if (!address || lat === undefined || lng === undefined) {
    throw new AppError(`${key} address, lat, and lng are required`, 400);
  }

  return {
    address,
    lat: Number(lat),
    lng: Number(lng),
  };
};

const getRoleSlug = (user) => user?.roleDetails?.slug || user?.roleDetails?.name || null;

const ensureDelegate = async ({ delegateId, delegatePhone }, transaction) => {
  if (!delegateId && !delegatePhone) {
    return null;
  }

  const where = delegateId ? { id: delegateId } : { phone: delegatePhone };
  const delegate = await User.findOne({
    where: {
      ...where,
      isDeleted: false,
      isActive: true,
      isBlocked: false,
    },
    include: [{ model: Role, as: "roleDetails", required: false }],
    transaction,
  });

  if (!delegate || !trackableRoleSlugs.has(getRoleSlug(delegate))) {
    throw new AppError("Assigned delegate was not found or is not trackable", 400);
  }

  return delegate;
};

const findNearestDelegate = async (pickupPoint, transaction) => {
  const locations = await DelegateLocation.findAll({
    include: [
      {
        model: User,
        as: "delegate",
        required: true,
        attributes: userPreviewAttributes,
        where: {
          isDeleted: false,
          isActive: true,
          isBlocked: false,
        },
        include: [{ model: Role, as: "roleDetails", required: false }],
      },
    ],
    order: [["recordedAt", "DESC"]],
    transaction,
  });

  const latestLocationByDelegate = new Map();

  for (const location of locations) {
    if (!trackableRoleSlugs.has(getRoleSlug(location.delegate))) {
      continue;
    }

    if (!latestLocationByDelegate.has(location.delegateId)) {
      latestLocationByDelegate.set(location.delegateId, location);
    }
  }

  let nearest = null;

  for (const location of latestLocationByDelegate.values()) {
    const distanceKm = haversineDistanceKm(pickupPoint.lat, pickupPoint.lng, Number(location.latitude), Number(location.longitude));

    if (!nearest || distanceKm < nearest.distanceKm) {
      nearest = {
        delegate: location.delegate,
        location,
        distanceKm,
      };
    }
  }

  return nearest;
};

const buildOrderPayload = ({ body, delegate, pickup, dropoff }) => ({
  keetaOrderId: getKeetaOrderId(body),
  delegateId: delegate.id,
  status: body.status || "pending",
  pickupAddress: pickup.address,
  pickupLat: pickup.lat,
  pickupLng: pickup.lng,
  dropoffAddress: dropoff.address,
  dropoffLat: dropoff.lat,
  dropoffLng: dropoff.lng,
  assignedAt: body.assignedAt || new Date(),
  customerName: normalizeNullableText(body.customerName),
  customerPhone: normalizeNullableText(body.customerPhone),
  notes: normalizeNullableText(body.notes),
  sourcePayload: body,
});

export const receiveKeetaOrder = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const keetaOrderId = getKeetaOrderId(req.body);
    const existingOrder = await DeliveryOrder.findOne({
      where: { keetaOrderId },
      include: [{ model: User, as: "delegate", required: false, attributes: userPreviewAttributes }],
      transaction,
    });

    if (existingOrder) {
      await transaction.commit();
      return res.status(200).json({
        meta: { status: 200, success: true },
        message: "Keeta order already exists",
        data: { order: existingOrder },
      });
    }

    const pickup = getPoint(req.body, "pickup");
    const dropoff = getPoint(req.body, "dropoff");
    let delegate = await ensureDelegate(
      {
        delegateId: req.body.delegateId,
        delegatePhone: normalizeNullableText(req.body.delegatePhone),
      },
      transaction
    );
    let assignment = { strategy: "keeta_delegate", distanceKm: null };

    if (!delegate) {
      const nearest = await findNearestDelegate(pickup, transaction);

      if (!nearest) {
        await transaction.rollback();
        return next(new AppError("No active delegate with a recorded location was found", 400));
      }

      delegate = nearest.delegate;
      assignment = {
        strategy: "nearest_delegate",
        distanceKm: Number(nearest.distanceKm.toFixed(2)),
        locationId: nearest.location.id,
      };
    }

    const order = await DeliveryOrder.create(buildOrderPayload({ body: req.body, delegate, pickup, dropoff }), { transaction });

    await OrderStatusLog.create(
      {
        orderId: order.id,
        userId: null,
        status: order.status,
        note: "Order received from Keeta",
        metadata: {
          source: "keeta",
          assignment,
        },
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "created",
        module: "orders",
        targetType: "delivery_order",
        targetId: order.id,
        newValue: {
          order,
          assignment,
        },
      },
      { transaction }
    );

    await transaction.commit();

    const createdOrder = await DeliveryOrder.findByPk(order.id, {
      include: [{ model: User, as: "delegate", required: false, attributes: userPreviewAttributes }],
    });

    await notifyUser(
      order.delegateId,
      {
        title: "أوردر جديد",
        body: `أوردر جديد من ${createdOrder.pickupAddress} إلى ${createdOrder.dropoffAddress}`,
        type: "new_order",
        data: {
          orderId: order.id,
          keetaOrderId: order.keetaOrderId,
          pickupAddress: order.pickupAddress,
          dropoffAddress: order.dropoffAddress,
        },
      },
      { io: req.app.get("io"), eventName: "new_order" }
    );

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Keeta order received successfully",
      data: {
        order: createdOrder,
        assignment,
      },
    });
  } catch (error) {
    await transaction.rollback();

    if (error.name === "SequelizeUniqueConstraintError") {
      try {
        const existingOrder = await DeliveryOrder.findOne({
          where: { keetaOrderId: getKeetaOrderId(req.body) },
          include: [{ model: User, as: "delegate", required: false, attributes: userPreviewAttributes }],
        });

        if (existingOrder) {
          return res.status(200).json({
            meta: { status: 200, success: true },
            message: "Keeta order already exists",
            data: { order: existingOrder },
          });
        }
      } catch {
        return next(error);
      }
    }

    return next(error);
  }
};
