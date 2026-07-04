import { Op } from "sequelize";
import { connectDB, sequelize } from "../database.connection.js";
import { Branch, BranchUser } from "../models/index.js";
import { BRANCH_USER_RELATION_TYPES } from "../models/BranchUser.js";

const run = async () => {
  let linkedCount = 0;

  try {
    await connectDB();

    const branches = await Branch.findAll({
      where: {
        supervisorId: {
          [Op.ne]: null,
        },
      },
      attributes: ["id", "supervisorId", "name"],
      order: [["id", "ASC"]],
    });

    for (const branch of branches) {
      const [, created] = await BranchUser.findOrCreate({
        where: {
          branchId: branch.id,
          userId: branch.supervisorId,
          relationType: BRANCH_USER_RELATION_TYPES.SUPERVISOR,
        },
        defaults: {
          branchId: branch.id,
          userId: branch.supervisorId,
          relationType: BRANCH_USER_RELATION_TYPES.SUPERVISOR,
        },
      });

      if (created) {
        linkedCount += 1;
      }
    }

    console.log(`Backfill complete. Linked ${linkedCount} branch supervisor relation(s).`);
  } catch (error) {
    console.error("Failed to backfill branch supervisors:", error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

run();
