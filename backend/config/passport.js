const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/User");

module.exports = function () {

  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: "/auth/google/callback"
      },
      async (accessToken, refreshToken, profile, done) => {

        try {

          if (!profile.emails || profile.emails.length === 0) {
            return done(new Error("No email found in Google account"), null);
          }

          const email = profile.emails[0].value;

          let user = await User.findOne({ email });

          if (!user) {

            user = await User.create({
              name: profile.displayName,
              email: email,
              googleId: profile.id,
              profileImage: profile.photos?.[0]?.value || "",
              role: "user",
              password: null   // No password for Google login
            });

          } else {

            // Update Google ID if missing
            if (!user.googleId) {
              user.googleId = profile.id;
              await user.save();
            }

          }

          return done(null, user);

        } catch (error) {
          return done(error, null);
        }

      }
    )
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });

};