import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  addTaskComment,
  allTasks,
  cancelTask,
  createTask,
  deleteTaskComment,
  oneTask,
  reassignTask,
  updateTask,
  updateTaskComment,
  updateTaskStatus,
} from "./tasks.controller.js";
import {
  addTaskCommentSchema,
  createTaskSchema,
  listTasksQuerySchema,
  reassignTaskSchema,
  taskCommentIdSchema,
  taskIdSchema,
  updateTaskCommentSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from "./tasks.validation.js";

const router = Router();

router
  .route("/")
  .get(authenticate, authorize("tasks.view"), validationMiddleware.validate(listTasksQuerySchema), allTasks)
  .post(authenticate, authorize("tasks.create"), validationMiddleware.validate(createTaskSchema), createTask);

router.patch("/:id/status", authenticate, authorize("tasks.update"), validationMiddleware.validate(updateTaskStatusSchema), updateTaskStatus);
router.patch("/:id/reassign", authenticate, authorize("tasks.assign"), validationMiddleware.validate(reassignTaskSchema), reassignTask);
// Judgment call: comments are treated as task updates because there is no dedicated tasks.comment permission.
router.post("/:id/comments", authenticate, authorize("tasks.update"), validationMiddleware.validate(addTaskCommentSchema), addTaskComment);
router
  .route("/:taskId/comments/:commentId")
  .patch(authenticate, validationMiddleware.validate(updateTaskCommentSchema), updateTaskComment)
  .delete(authenticate, validationMiddleware.validate(taskCommentIdSchema), deleteTaskComment);
// Judgment call: cancel/delete is modeled as a task state update because there is no seeded tasks.delete permission.
router.patch("/:id/cancel", authenticate, authorize("tasks.update"), validationMiddleware.validate(taskIdSchema), cancelTask);

router
  .route("/:id")
  .get(authenticate, authorize("tasks.view"), validationMiddleware.validate(taskIdSchema), oneTask)
  .patch(authenticate, authorize("tasks.update"), validationMiddleware.validate(updateTaskSchema), updateTask)
  // Judgment call: delete maps to task cancellation, so tasks.update is used instead of an unavailable tasks.delete permission.
  .delete(authenticate, authorize("tasks.update"), validationMiddleware.validate(taskIdSchema), cancelTask);

export default router;
