process.env.NODE_ENV = 'production';
import { connectDB } from './database/database.connection.js';
import { sequelize } from './database/config/database.js';

async function run() {
  try {
    await connectDB();
    console.log('Connected to DB.');

    const transaction = await sequelize.transaction();

    try {
      console.log('Disabling foreign key checks...');
      await sequelize.query('SET FOREIGN_KEY_CHECKS = 0;', { transaction });

      console.log('Clearing vehicles-related tables...');
      await sequelize.query('TRUNCATE TABLE vehicles;', { transaction });
      
      await sequelize.query('TRUNCATE TABLE vehicle_assignments;', { transaction }).catch(err => console.log('vehicle_assignments not truncated:', err.message));
      await sequelize.query('TRUNCATE TABLE vehicle_checks;', { transaction }).catch(err => console.log('vehicle_checks not truncated:', err.message));
      await sequelize.query('TRUNCATE TABLE vehicle_status_logs;', { transaction }).catch(err => console.log('vehicle_status_logs not truncated:', err.message));

      console.log('Setting vehicleId references to NULL...');
      await sequelize.query('UPDATE fuel_logs SET vehicleId = NULL;', { transaction }).catch(err => console.log('fuel_logs not updated:', err.message));
      await sequelize.query('UPDATE routes SET vehicleId = NULL;', { transaction }).catch(err => console.log('routes not updated:', err.message));

      console.log('Re-enabling foreign key checks...');
      await sequelize.query('SET FOREIGN_KEY_CHECKS = 1;', { transaction });

      await transaction.commit();
      console.log('All vehicles successfully deleted!');
    } catch (err) {
      await transaction.rollback();
      console.error('Error during cleanup, transaction rolled back:', err);
    }
  } catch (err) {
    console.error('Failed to run clean script:', err);
  }
  process.exit(0);
}

run();
