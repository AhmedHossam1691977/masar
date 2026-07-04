import { Branch, Task, TaskComment, TaskUpdate, User } from "../../../database/models/index.js";
import { sequelize } from "../../../database/config/database.js";
import { logActivity } from "../../services/audit.service.js";
import { notifyUser } from "../../services/notification.service.js";
import { canAccessSelfOrPermission } from "../../middleware/authorizeSelfOrPermission.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const normalizeNullableText = (value) => (value === "" ? null : value);

const taskInclude = [
  { model: User, as: "assignedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
  { model: User, as: "assignedTo", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
  { model: Branch, as: "branch", required: false },
];

const taskDetailsInclude = [
  ...taskInclude,
  {
    model: TaskUpdate,
    as: "updates",
    required: false,
    separate: true,
    order: [["createdAt", "DESC"]],
    include: [{ model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
  },
  {
    model: TaskComment,
    as: "comments",
    required: false,
    separate: true,
    order: [["createdAt", "DESC"]],
    include: [{ model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
  },
];

const buildTaskPayload = (body) => ({
  ...body,
  description: normalizeNullableText(body.description),
  branchId: body.branchId ?? null,
  dueAt: body.dueAt ?? null,
  dueDate: body.dueDate ?? null,
  locationAddress: normalizeNullableText(body.locationAddress),
  latitude: body.latitude ?? null,
  longitude: body.longitude ?? null,
});

export const createTask = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const task = await Task.create(
      buildTaskPayload({
        ...req.body,
        assignedById: req.user.id,
      }),
      { transaction }
    );

    await TaskUpdate.create(
      {
        taskId: task.id,
        userId: task.assignedById,
        status: task.status === "completed" ? "done" : task.status,
        note: "Task created",
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "created",
        module: "tasks",
        targetType: "task",
        targetId: task.id,
        newValue: task,
      },
      { transaction }
    );

    await transaction.commit();

    await notifyUser(
      task.assignedToId,
      {
        title: "New task assigned",
        body: task.title,
        type: "task_created",
        payload: {
          taskId: task.id,
          assignedById: task.assignedById,
          status: task.status,
        },
      },
      { io: req.app.get("io") }
    );

    const createdTask = await Task.findByPk(task.id, {
      include: taskDetailsInclude,
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Task created successfully",
      data: { task: createdTask },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const allTasks = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, Task)
      .fields()
      .search(["title", "description", "status", "priority", "locationAddress"])
      .filter()
      .sort()
      .pagination();

    const options = {
      ...apiFeatures.getOptions(),
      include: taskInclude,
    };

    const { count, rows: tasks } = await Task.findAndCountAll(options);

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: tasks.length,
        tasks,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const oneTask = async (req, res, next) => {
  try {
    const task = await Task.findByPk(req.params.id, {
      include: taskDetailsInclude,
    });

    if (!task) {
      return next(new AppError("Task not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { task },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateTaskStatus = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const task = await Task.findByPk(req.params.id, { transaction });

    if (!task) {
      await transaction.rollback();
      return next(new AppError("Task not found", 404));
    }

    const nextStatus = req.body.status;
    const oldValue = task.toJSON();

    await task.update(
      {
        status: nextStatus,
        completedAt: ["done", "completed"].includes(nextStatus) ? new Date() : null,
      },
      { transaction }
    );

    await TaskUpdate.create(
      {
        taskId: task.id,
        userId: req.user.id,
        status: nextStatus === "completed" ? "done" : nextStatus,
        note: normalizeNullableText(req.body.note),
        attachmentUrl: normalizeNullableText(req.body.attachmentUrl),
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "status_update",
        module: "tasks",
        targetType: "task",
        targetId: task.id,
        oldValue,
        newValue: task,
      },
      { transaction }
    );

    await transaction.commit();

    if (["completed", "cancelled"].includes(nextStatus)) {
      await notifyUser(
        task.assignedById,
        {
          title: `Task ${nextStatus}`,
          body: task.title,
          type: `task_${nextStatus}`,
          payload: {
            taskId: task.id,
            assignedToId: task.assignedToId,
            status: nextStatus,
          },
        },
        { io: req.app.get("io") }
      );
    }

    const updatedTask = await Task.findByPk(task.id, {
      include: taskDetailsInclude,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Task status updated successfully",
      data: { task: updatedTask },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const reassignTask = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const task = await Task.findByPk(req.params.id, { transaction });

    if (!task) {
      await transaction.rollback();
      return next(new AppError("Task not found", 404));
    }

    const assignee = await User.findByPk(req.body.assignedToId, {
      attributes: ["id", "name", "email", "phone", "profileImage"],
      transaction,
    });

    if (!assignee) {
      await transaction.rollback();
      return next(new AppError("Assigned user not found", 404));
    }

    const oldValue = task.toJSON();
    const previousAssignedToId = task.assignedToId;

    await task.update(
      {
        assignedToId: req.body.assignedToId,
      },
      { transaction }
    );

    await TaskUpdate.create(
      {
        taskId: task.id,
        userId: req.user.id,
        status: task.status === "completed" ? "done" : task.status,
        note: `Task reassigned from user ${previousAssignedToId} to user ${req.body.assignedToId}`,
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "reassigned",
        module: "tasks",
        targetType: "task",
        targetId: task.id,
        oldValue,
        newValue: task,
      },
      { transaction }
    );

    await transaction.commit();

    await notifyUser(
      task.assignedToId,
      {
        title: "Task reassigned to you",
        body: task.title,
        type: "task_reassigned",
        payload: {
          taskId: task.id,
          assignedById: req.user.id,
          previousAssignedToId,
          assignedToId: task.assignedToId,
          status: task.status,
        },
      },
      { io: req.app.get("io") }
    );

    const updatedTask = await Task.findByPk(task.id, {
      include: taskDetailsInclude,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Task reassigned successfully",
      data: { task: updatedTask },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const updateTask = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const task = await Task.findByPk(req.params.id, { transaction });

    if (!task) {
      await transaction.rollback();
      return next(new AppError("Task not found", 404));
    }

    const oldValue = task.toJSON();
    await task.update(buildTaskPayload(req.body), { transaction });

    await TaskUpdate.create(
      {
        taskId: task.id,
        userId: req.user.id,
        status: task.status === "completed" ? "done" : task.status,
        note: "Task details updated",
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "updated",
        module: "tasks",
        targetType: "task",
        targetId: task.id,
        oldValue,
        newValue: task,
      },
      { transaction }
    );

    await transaction.commit();

    const updatedTask = await Task.findByPk(task.id, {
      include: taskDetailsInclude,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Task updated successfully",
      data: { task: updatedTask },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const addTaskComment = async (req, res, next) => {
  try {
    const task = await Task.findByPk(req.params.id);

    if (!task) {
      return next(new AppError("Task not found", 404));
    }

    const comment = await TaskComment.create({
      taskId: task.id,
      userId: req.user.id,
      comment: req.body.comment,
      attachment: normalizeNullableText(req.body.attachment),
    });

    const createdComment = await TaskComment.findByPk(comment.id, {
      include: [{ model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
    });
    await logActivity(
      req,
      {
        action: "task_comment_added",
        module: "tasks",
        targetType: "task_comment",
        targetId: comment.id,
        newValue: {
          taskId: task.id,
          commentId: comment.id,
          userId: req.user.id,
        },
      },
      { audit: false }
    );

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Task comment added successfully",
      data: { comment: createdComment },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateTaskComment = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const comment = await TaskComment.findOne({
      where: {
        id: req.params.commentId,
        taskId: req.params.taskId,
      },
      transaction,
    });

    if (!comment) {
      await transaction.rollback();
      return next(new AppError("Task comment not found", 404));
    }

    if (!(await canAccessSelfOrPermission(req, comment.userId, "tasks.update"))) {
      await transaction.rollback();
      return next(new AppError("Forbidden", 403));
    }

    const oldValue = comment.toJSON();
    await comment.update(
      {
        ...(req.body.comment !== undefined && { comment: req.body.comment }),
        ...(req.body.attachment !== undefined && { attachment: normalizeNullableText(req.body.attachment) }),
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "task_comment_updated",
        module: "tasks",
        targetType: "task_comment",
        targetId: comment.id,
        oldValue,
        newValue: comment,
      },
      { transaction }
    );

    await transaction.commit();

    const updatedComment = await TaskComment.findByPk(comment.id, {
      include: [{ model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Task comment updated successfully",
      data: { comment: updatedComment },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const deleteTaskComment = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const comment = await TaskComment.findOne({
      where: {
        id: req.params.commentId,
        taskId: req.params.taskId,
      },
      transaction,
    });

    if (!comment) {
      await transaction.rollback();
      return next(new AppError("Task comment not found", 404));
    }

    if (!(await canAccessSelfOrPermission(req, comment.userId, "tasks.update"))) {
      await transaction.rollback();
      return next(new AppError("Forbidden", 403));
    }

    const oldValue = comment.toJSON();
    await comment.destroy({ transaction });

    await logActivity(
      req,
      {
        action: "task_comment_deleted",
        module: "tasks",
        targetType: "task_comment",
        targetId: comment.id,
        oldValue,
        newValue: null,
      },
      { transaction }
    );

    await transaction.commit();

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Task comment deleted successfully",
      data: null,
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const cancelTask = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const task = await Task.findByPk(req.params.id, { transaction });

    if (!task) {
      await transaction.rollback();
      return next(new AppError("Task not found", 404));
    }

    const oldValue = task.toJSON();
    await task.update(
      {
        status: "cancelled",
        completedAt: null,
      },
      { transaction }
    );

    await TaskUpdate.create(
      {
        taskId: task.id,
        userId: task.assignedById,
        status: "cancelled",
        note: "Task cancelled",
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "cancelled",
        module: "tasks",
        targetType: "task",
        targetId: task.id,
        oldValue,
        newValue: task,
      },
      { transaction }
    );

    await transaction.commit();

    await notifyUser(
      task.assignedById,
      {
        title: "Task cancelled",
        body: task.title,
        type: "task_cancelled",
        payload: {
          taskId: task.id,
          assignedToId: task.assignedToId,
          status: "cancelled",
        },
      },
      { io: req.app.get("io") }
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Task cancelled successfully",
      data: null,
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const deleteTask = cancelTask;
