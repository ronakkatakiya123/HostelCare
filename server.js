require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const db = require('./db');
const complaintDB = require('./complaintDB');

// Initialize MongoDB connection on server start
complaintDB.connectDB();

app.use(express.json());
app.use(express.static(__dirname));

// ==========================================
// Practical 10 MongoDB Complaint CRUD Endpoints
// ==========================================

// 1. READ: Get all complaints (find().toArray())
app.get('/api/complaints', async (req, res) => {
  try {
    const complaints = await complaintDB.getAllComplaints();
    res.json(complaints);
  } catch (error) {
    console.error('Error fetching complaints from MongoDB:', error);
    res.status(500).json({ error: 'Failed to fetch complaints from database' });
  }
});

// 2. CREATE: Push new complaint into MongoDB (insertOne())
app.post('/api/complaints', async (req, res) => {
  const { category, room, description, studentRoll } = req.body;
  if (!category || !room || !description || !studentRoll) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const complaints = await complaintDB.getAllComplaints();
    const nextId = complaints.length > 0 ? Math.max(...complaints.map(c => Number(c.id) || 0)) + 1 : 101;

    const newComplaint = {
      id: nextId,
      studentRoll,
      category,
      room,
      description,
      status: 'Pending',
      worker: ''
    };

    await complaintDB.insertComplaint(newComplaint);
    res.status(201).json(newComplaint);
  } catch (error) {
    console.error('Error saving complaint to MongoDB:', error);
    res.status(500).json({ error: 'Failed to save complaint to MongoDB' });
  }
});

// 3. UPDATE: Update status and/or worker (updateOne())
app.put('/api/complaints/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { status, worker } = req.body;

  try {
    const existing = await complaintDB.getComplaintById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    const updateFields = {};
    if (status !== undefined) updateFields.status = status;
    if (worker !== undefined) updateFields.worker = worker;

    await complaintDB.updateComplaint(id, updateFields);
    const updated = await complaintDB.getComplaintById(id);
    res.json(updated);
  } catch (error) {
    console.error('Error updating complaint in MongoDB:', error);
    res.status(500).json({ error: 'Failed to update complaint' });
  }
});

// 4. DELETE: Delete complaint from MongoDB (deleteOne())
app.delete('/api/complaints/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);

  try {
    const existing = await complaintDB.getComplaintById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    await complaintDB.deleteComplaint(id);
    res.json({ message: 'Complaint deleted successfully', id });
  } catch (error) {
    console.error('Error deleting complaint in MongoDB:', error);
    res.status(500).json({ error: 'Failed to delete complaint' });
  }
});

// ==========================================
// Practical 8 MySQL Auth & User Operations
// ==========================================

// 1. User Registration (Demonstrates Part II: Select Unique + Part I: Insert Record)
app.post('/api/register', (req, res) => {
  const { name, username, email, password, role } = req.body;

  if (!name || !username || !email || !password) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const validRoles = ['student', 'worker', 'admin'];
  const userRole = validRoles.includes(role) ? role : 'student';

  db.selectUniqueUser(username, (err, existingUser) => {
    if (err) {
      console.error('Database query error:', err);
      return res.status(500).json({ error: 'Database query error.' });
    }
    if (existingUser) {
      return res.status(409).json({ error: 'Username/Roll No already registered.' });
    }

    db.insertUser({ name, username, email, password, role: userRole }, (err, result) => {
      if (err) {
        console.error('Error inserting user:', err);
        return res.status(500).json({ error: 'Failed to create user.' });
      }
      res.status(201).json({
        message: 'User registered successfully!',
        id: result.insertId
      });
    });
  });
});

app.post('/api/login', (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  db.selectUniqueUser(username, (err, user) => {
    if (err) {
      console.error('Database login query error:', err);
      return res.status(500).json({ error: 'Database query error.' });
    }

    const isPasswordValid = user && (user.role === 'admin'
      ? user.password === password
      : user.password === db.encryptPassword(password));

    if (!user || !isPasswordValid || user.role !== role) {
      return res.status(401).json({ error: 'Invalid username, password, or role.' });
    }

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role
      }
    });
  });
});



app.post('/api/forgot-password/verify', (req, res) => {
  const { username, email } = req.body;

  if (!username || !email) {
    return res.status(400).json({ error: 'Both username and email are required.' });
  }

  db.verifyUserByUsernameAndEmail(username.trim(), email.trim(), (err, user) => {
    if (err) {
      console.error('Error verifying user:', err);
      return res.status(500).json({ error: 'Database error occurred.' });
    }

    if (!user) {
      return res.status(404).json({ error: 'No account found matching this username and email.' });
    }

    res.json({
      verified: true,
      name: user.name,
      username: user.username,
      message: 'User verified successfully!'
    });
  });
});


app.post('/api/forgot-password/reset', (req, res) => {
  const { username, email, newPassword } = req.body;

  if (!username || !email || !newPassword) {
    return res.status(400).json({ error: 'Username, email, and new password are required.' });
  }

  db.resetUserPassword(username.trim(), email.trim(), newPassword, (err, result) => {
    if (err) {
      console.error('Error resetting password:', err);
      return res.status(500).json({ error: 'Failed to reset password in database.' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User verification failed or account not found.' });
    }

    res.json({ message: 'Password updated successfully! You can now log in.' });
  });
});


app.get('/api/users', (req, res) => {
  db.selectAllUsers((err, users) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch users.' });
    }
    res.json(users);
  });
});

app.get('/api/workers', (req, res) => {
  const sql = "SELECT id, name, username, email FROM users WHERE role = 'worker'";
  db.connection.query(sql, (err, workers) => {
    if (err) {
      console.error('Error fetching workers:', err);
      return res.status(500).json({ error: 'Failed to fetch workers from database.' });
    }
    res.json(workers);
  });
});


app.put('/api/users/:username/password', (req, res) => {
  const { username } = req.params;
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ error: 'New password is required.' });
  }

  db.updateUserPassword(username, password, (err, result) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to update password.' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ message: 'Password updated successfully.' });
  });
});


app.delete('/api/users/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  db.deleteUser(id, (err, result) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to delete user.' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ message: 'User deleted successfully.' });
  });
});

app.listen(PORT, () => {
  console.log(`Hostel Complaint Portal server running at http://localhost:${PORT}/login.html`);
});
