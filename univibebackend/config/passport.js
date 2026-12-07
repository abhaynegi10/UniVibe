// config/passport.js
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const crypto = require('crypto');
const User = require('../models/User');

// Returns a username that is not yet taken (username is unique in the schema)
async function uniqueUsername(base) {
    const clean = (base || '').trim().slice(0, 20) || 'user';
    if (!(await User.exists({ username: clean }))) return clean;
    for (let i = 0; i < 5; i++) {
        const candidate = `${clean.slice(0, 15)}_${crypto.randomBytes(2).toString('hex')}`;
        if (!(await User.exists({ username: candidate }))) return candidate;
    }
    return `user_${crypto.randomBytes(6).toString('hex')}`;
}

// Auth is JWT-based (session: false on the Google routes), so no
// serializeUser/deserializeUser is needed.
module.exports = function (passport) {
    passport.use(
        new GoogleStrategy(
            {
                clientID: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                callbackURL: '/api/auth/google/callback', // Must match Google Console & routes/auth.js
                proxy: true // Behind a proxy on Render
            },
            async (accessToken, refreshToken, profile, done) => {
                try {
                    let user = await User.findOne({ googleId: profile.id });
                    if (user) return done(null, user);

                    const username = await uniqueUsername(profile.displayName || `user${profile.id.substring(0, 6)}`);
                    user = await User.create({
                        googleId: profile.id,
                        username,
                        gender: 'other',     // user can change later
                        preference: 'any'
                    });
                    done(null, user);
                } catch (err) {
                    console.error('Error during Google Strategy:', err.message);
                    done(err, null);
                }
            }
        )
    );
};
