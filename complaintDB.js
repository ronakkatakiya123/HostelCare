require('dotenv').config();
const { MongoClient } = require('mongodb');

const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017';
const client = new MongoClient(uri);

const dbName = process.env.MONGO_DB_NAME || 'fsd_p3_db';
const collectionName = process.env.MONGO_COLLECTION || 'complaint_tickets';

let db;
let complaintsCollection;

async function connectDB() {
  try {
    await client.connect();
    console.log('Connected successfully to MongoDB at ' + uri);

    db = client.db(dbName);

    const existingCollections = await db.listCollections({ name: collectionName }).toArray();
    if (existingCollections.length === 0) {
      await db.createCollection(collectionName);
      console.log(`Created new MongoDB collection '${collectionName}' in database '${dbName}'.`);
    }

    complaintsCollection = db.collection(collectionName);
    return complaintsCollection;
  } catch (err) {
    console.error('Error connecting to MongoDB:', err.message);
    return null;
  }
}

async function insertComplaint(complaint) {
  if (!complaintsCollection) await connectDB();
  complaint.createdAt = complaint.createdAt || new Date();
  const result = await complaintsCollection.insertOne(complaint);
  return result;
}

async function getAllComplaints() {
  if (!complaintsCollection) await connectDB();
  const documents = await complaintsCollection.find({}).toArray();
  return documents;
}

async function getComplaintById(id) {
  if (!complaintsCollection) await connectDB();
  const complaint = await complaintsCollection.findOne({ id: Number(id) });
  return complaint;
}

async function updateComplaint(id, updateFields) {
  if (!complaintsCollection) await connectDB();
  const result = await complaintsCollection.updateOne(
    { id: Number(id) },
    { $set: updateFields }
  );
  return result;
}

async function deleteComplaint(id) {
  if (!complaintsCollection) await connectDB();
  const result = await complaintsCollection.deleteOne({ id: Number(id) });
  return result;
}

module.exports = {
  connectDB,
  insertComplaint,
  getAllComplaints,
  getComplaintById,
  updateComplaint,
  deleteComplaint
};
