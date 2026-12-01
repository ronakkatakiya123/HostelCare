require('dotenv').config();
const mysql = require('mysql');
const crypto = require('crypto');


function encryptPassword(password) {
  if (!password) return '';
  return crypto.createHash('sha256').update(password).digest('hex');
}

const mysqlHost = process.env.MYSQL_HOST || 'localhost';
const mysqlPort = Number(process.env.MYSQL_PORT) || 3306;
const mysqlUser = process.env.MYSQL_USER || 'root';
const mysqlPassword = process.env.MYSQL_PASSWORD || '';
const mysqlDatabase = process.env.MYSQL_DATABASE || 'hostel_db';
const mysqlConnectionLimit = Number(process.env.MYSQL_CONNECTION_LIMIT) || 10;

const pool = mysql.createPool({
  connectionLimit: mysqlConnectionLimit,
  host: mysqlHost,
  port: mysqlPort,
  user: mysqlUser,
  password: mysqlPassword,
  database: mysqlDatabase,
  multipleStatements: true
});

const initConn = mysql.createConnection({
  host: mysqlHost,
  port: mysqlPort,
  user: mysqlUser,
  password: mysqlPassword
});

initConn.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL server:', err.message);
    console.error('Please make sure MySQL is started in your XAMPP Control Panel!');
    return;
  }
  console.log('Connected to MySQL server for initialization');

  initConn.query('CREATE DATABASE IF NOT EXISTS ??', [mysqlDatabase], (createDbErr) => {
    initConn.end();
    if (createDbErr) {
      console.error('Error creating database:', createDbErr);
      return;
    }
    console.log(`Database ${mysqlDatabase} created or already exists`);

    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(100) NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'student',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    pool.query(createTableQuery, (tableErr) => {
      if (tableErr) {
        console.error('Error creating users table:', tableErr);
        return;
      }
      console.log("Table 'users' created or already exists");

      const adminDefaultPassword = process.env.ADMIN_DEFAULT_PASSWORD || 'admin123';
      const workerDefaultPassword = process.env.WORKER_DEFAULT_PASSWORD || 'worker123';
      const studentDefaultPassword = process.env.STUDENT_DEFAULT_PASSWORD || 'student123';

      const seedUsers = [
        ['Hostel Warden', 'admin', 'admin@hostel.edu', adminDefaultPassword, 'admin'],
        ['Ramesh Kumar', 'W01', 'ramesh@hostel.edu', encryptPassword(workerDefaultPassword), 'worker'],
        ['Suresh Verma', 'W02', 'suresh@hostel.edu', encryptPassword(workerDefaultPassword), 'worker'],
        ['Student Demo', '21BCE104', 'demo@hostel.edu', encryptPassword(studentDefaultPassword), 'student']
      ];
      const seedQuery = `INSERT IGNORE INTO users (name, username, email, password, role) VALUES ?`;
      pool.query(seedQuery, [seedUsers], (seedErr) => {
        if (seedErr) {
          console.error('Error seeding default users:', seedErr);
        } else {
          console.log('Default demo accounts verified/seeded.');
        }

        pool.query("SELECT id, password, role FROM users WHERE role != 'admin'", (migErr, rows) => {
          if (!migErr && rows) {
            rows.forEach((row) => {
              if (row.password.length !== 64 || !/^[0-9a-f]{64}$/i.test(row.password)) {
                const encrypted = encryptPassword(row.password);
                pool.query("UPDATE users SET password = ? WHERE id = ?", [encrypted, row.id]);
              }
            });
          }
        });
      });
    });
  });
});

function insertUser(userData, callback) {
  const { name, username, email, password, role } = userData;
  const userRole = role || 'student';
  const finalPassword = userRole === 'admin' ? password : encryptPassword(password);

  const sql = 'INSERT INTO users (name, username, email, password, role) VALUES (?, ?, ?, ?, ?)';
  pool.query(sql, [name, username, email, finalPassword, userRole], callback);
}

function updateUserPassword(username, newPassword, callback) {
  selectUniqueUser(username, (err, user) => {
    if (err) return callback(err);
    if (!user) return callback(null, { affectedRows: 0 });

    const finalPassword = user.role === 'admin' ? newPassword : encryptPassword(newPassword);
    const sql = 'UPDATE users SET password = ? WHERE username = ?';
    pool.query(sql, [finalPassword, username], callback);
  });
}

function selectUniqueUser(username, callback) {
  const sql = 'SELECT * FROM users WHERE username = ? LIMIT 1';
  pool.query(sql, [username], (err, results) => {
    if (err) return callback(err);
    callback(null, results && results.length > 0 ? results[0] : null);
  });
}

function selectAllUsers(callback) {
  const sql = 'SELECT id, name, username, email, role, created_at FROM users';
  pool.query(sql, callback);
}

function deleteUser(id, callback) {
  const sql = 'DELETE FROM users WHERE id = ?';
  pool.query(sql, [id], callback);
}

function dropUsersTable(callback) {
  const sql = 'DROP TABLE IF EXISTS users';
  pool.query(sql, callback);
}

function verifyUserByUsernameAndEmail(username, email, callback) {
  const sql = 'SELECT id, name, username, email, role FROM users WHERE username = ? AND email = ? LIMIT 1';
  pool.query(sql, [username, email], (err, results) => {
    if (err) return callback(err);
    callback(null, results && results.length > 0 ? results[0] : null);
  });
}

function resetUserPassword(username, email, newPassword, callback) {
  verifyUserByUsernameAndEmail(username, email, (err, user) => {
    if (err) return callback(err);
    if (!user) return callback(null, { affectedRows: 0 });

    const finalPassword = user.role === 'admin' ? newPassword : encryptPassword(newPassword);
    const sql = 'UPDATE users SET password = ? WHERE username = ? AND email = ?';
    pool.query(sql, [finalPassword, username, email], callback);
  });
}

module.exports = {
  connection: pool,
  pool,
  encryptPassword,
  insertUser,
  updateUserPassword,
  selectUniqueUser,
  selectAllUsers,
  deleteUser,
  dropUsersTable,
  verifyUserByUsernameAndEmail,
  resetUserPassword
};
