const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose");

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
  },
});

// Adds username, hash, salt fields + register/authenticate methods automatically
userSchema.plugin(passportLocalMongoose);

module.exports = mongoose.model("User", userSchema);