export const logRequests = (req, res, next) => {
  const who = req.session.user ? req.session.user.username : 'guest';
  console.log(`[${new Date().toUTCString()}] ${req.method} ${req.originalUrl} (${who})`);
  next();
};

export const redirectIfLoggedIn = (req, res, next) => {
  if (req.session.user) return res.redirect('/profile');
  next();
};

export const requireLogin = (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  next();
};