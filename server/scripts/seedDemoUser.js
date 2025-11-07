const mongoose = require('mongoose');
const User = require('../models/User');
const GameData = require('../models/GameData');
require('dotenv').config();

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-tutor-ai';

async function seedDemoUser() {
  await mongoose.connect(MONGO_URI);

  const email = 'demo@smarttutor.ai';
  const password = 'demo123';
  const name = 'Demo User';

  let user = await User.findOne({ email });
  if (!user) {
    user = new User({ name, email, password });
    await user.save();
    console.log('Demo user created.');
  } else {
    user.password = password;
    await user.save();
    console.log('Demo user password updated.');
  }

  let gameData = await GameData.findOne({ user: user._id });
  if (!gameData) {
    gameData = new GameData({ user: user._id, currentLevel: 1, coins: 100, gems: 5 });
    await gameData.save();
    console.log('Demo user game data created.');
  }

  await mongoose.disconnect();
  console.log('Done.');
}

seedDemoUser().catch(console.error);
