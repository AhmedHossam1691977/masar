import { Notification } from "../../../database/models/index.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const requireAuthenticatedUserId = (req) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError("Authenticated user is required for notification endpoints", 401);
  }

  return userId;
};

export const allNotifications = async (req, res, next) => {
  try {
    const userId = requireAuthenticatedUserId(req);

    const apiFeatures = new ApiFeatures(req.query, Notification).fields().filter().sort().pagination();

    apiFeatures.queryOptions.where.userId = userId;

    if (req.query.isRead !== undefined) {
      apiFeatures.queryOptions.where.isRead = req.query.isRead;
    }

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["createdAt", "DESC"]];
    }

    const { count, rows: notifications } = await Notification.findAndCountAll(apiFeatures.getOptions());

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: notifications.length,
        notifications,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const userId = requireAuthenticatedUserId(req);

    const notification = await Notification.findOne({
      where: {
        id: req.params.id,
        userId,
      },
    });

    if (!notification) {
      return next(new AppError("Notification not found", 404));
    }

    await notification.update({
      isRead: true,
      readAt: notification.readAt || new Date(),
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { notification },
    });
  } catch (error) {
    return next(error);
  }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    const userId = requireAuthenticatedUserId(req);

    const [updatedCount] = await Notification.update(
      {
        isRead: true,
        readAt: new Date(),
      },
      {
        where: {
          userId,
          isRead: false,
        },
      }
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { updatedCount },
    });
  } catch (error) {
    return next(error);
  }
};
