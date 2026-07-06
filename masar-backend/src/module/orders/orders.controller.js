import { Op } from "sequelize";
import { sequelize } from "../../../database/config/database.js";
import { DeliveryOrder, OrderStatusLog, User } from "../../../database/models/index.js";
import { canAccessSelfOrPermission } from "../../middleware/authorizeSelfOrPermission.js";
import { userHasPermission } from "../../middleware/authorize.js";
import { logActivity } from "../../services/audit.service.js";
import { notifyUser } from "../../services/notification.service.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const userPreviewAttributes = ["id", "name", "email", "phone", "profileImage"];

const orderInclude = [{ model: User, as: "delegate", required: false, attributes: userPreviewAttributes }];

const orderDetailsInclude = [
  ...orderInclude,
  {
    model: OrderStatusLog,
    as: "statusLogs",
    required: false,
    separate: true,
    order: [["createdAt", "ASC"]],
    include: [{ model: User, as: "user", required: false, attributes: userPreviewAttributes }],
  },
];

const normalizeNullableText = (value) => (value === "" ? null : value);

const durationSeconds = (from, to) => {
  if (!from || !to) {
    return null;
  }

  const start = new Date(from).getTime();
  const end = new Date(to).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return null;
  }

  return Math.round((end - start) / 1000);
};

const serializeOrder = (order) => {
  const value = order?.toJSON ? order.toJSON() : order;

  if (!value) {
    return value;
  }

  return {
    ...value,
    totalDurationSeconds: durationSeconds(value.assignedAt, value.deliveredAt),
    activeDeliverySeconds: durationSeconds(value.pickedUpAt || value.assignedAt, value.deliveredAt),
  };
};

const buildListWhere = (req) => {
  const where = {};

  if (req.query.delegateId && req.query.delegateId !== "me") {
    where.delegateId = req.query.delegateId;
  }

  if (req.query.delegateId === "me") {
    where.delegateId = req.user.id;
  }

  if (req.query.status) {
    where.status = req.query.status;
  }

  if (req.query.dateFrom || req.query.dateTo) {
    where.assignedAt = {};

    if (req.query.dateFrom) {
      where.assignedAt[Op.gte] = req.query.dateFrom;
    }

    if (req.query.dateTo) {
      where.assignedAt[Op.lte] = req.query.dateTo;
    }
  }

  return where;
};

export const allOrders = async (req, res, next) => {
  try {
    const canViewAll = await userHasPermission(req, "orders.view");

    if (!canViewAll) {
      if (req.query.delegateId && req.query.delegateId !== "me" && String(req.query.delegateId) !== String(req.user.id)) {
        return next(new AppError("Forbidden", 403));
      }

      req.query.delegateId = "me";
    }

    const featureQuery = { ...req.query };
    delete featureQuery.delegateId;
    delete featureQuery.dateFrom;
    delete featureQuery.dateTo;

    const apiFeatures = new ApiFeatures(featureQuery, DeliveryOrder)
      .fields()
      .search(["keetaOrderId", "status", "pickupAddress", "dropoffAddress", "customerName", "customerPhone", "notes"])
      .filter()
      .sort()
      .pagination();

    apiFeatures.queryOptions.where = {
      ...apiFeatures.queryOptions.where,
      ...buildListWhere(req),
    };

    const { count, rows: orders } = await DeliveryOrder.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: orderInclude,
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: orders.length,
        orders: orders.map(serializeOrder),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const oneOrder = async (req, res, next) => {
  try {
    const order = await DeliveryOrder.findByPk(req.params.id, {
      include: orderDetailsInclude,
    });

    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    if (!(await canAccessSelfOrPermission(req, order.delegateId, "orders.view"))) {
      return next(new AppError("Forbidden", 403));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { order: serializeOrder(order) },
    });
  } catch (error) {
    return next(error);
  }
};

const getTimestampUpdatesForStatus = (order, nextStatus, timestamp) => {
  const effectiveTimestamp = timestamp ? new Date(timestamp) : new Date();

  if (nextStatus === "in_progress") {
    return { pickedUpAt: order.pickedUpAt || effectiveTimestamp };
  }

  if (nextStatus === "delivered") {
    return {
      pickedUpAt: order.pickedUpAt || effectiveTimestamp,
      deliveredAt: effectiveTimestamp,
    };
  }

  return {};
};

export const updateOrderStatus = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const order = await DeliveryOrder.findByPk(req.params.id, { transaction });

    if (!order) {
      await transaction.rollback();
      return next(new AppError("Order not found", 404));
    }

    const canUpdate = await userHasPermission(req, "orders.update");
    const canViewAll = await userHasPermission(req, "orders.view");
    const isOwner = String(order.delegateId) === String(req.user.id);

    if ((!isOwner || !canUpdate) && !canViewAll) {
      await transaction.rollback();
      return next(new AppError("Forbidden", 403));
    }

    const oldValue = order.toJSON();
    const nextStatus = req.body.status;

    await order.update(
      {
        status: nextStatus,
        ...getTimestampUpdatesForStatus(order, nextStatus, req.body.timestamp),
      },
      { transaction }
    );

    await OrderStatusLog.create(
      {
        orderId: order.id,
        userId: req.user.id,
        status: nextStatus,
        note: normalizeNullableText(req.body.note),
        metadata: {
          source: "frontend",
          timestamp: req.body.timestamp || null,
        },
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "status_update",
        module: "orders",
        targetType: "delivery_order",
        targetId: order.id,
        oldValue,
        newValue: order,
      },
      { transaction }
    );

    await transaction.commit();

    const updatedOrder = await DeliveryOrder.findByPk(order.id, {
      include: orderDetailsInclude,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Order status updated successfully",
      data: { order: serializeOrder(updatedOrder) },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};
