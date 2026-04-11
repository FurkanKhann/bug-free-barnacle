require('dotenv').config();
const mongoose = require('mongoose');

console.log('URI:', process.env.MONGO_URI);
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('SUCCESS! MongoDB Connected.');
    process.exit(0);
  })
  .catch(err => {
    console.error('FAILED!', err);
    process.exit(1);
  });
