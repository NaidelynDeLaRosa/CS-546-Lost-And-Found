import { Router } from 'express';
import validation from '../validation.js';
import {
  createUser,
  authenticateUsername,
  authenticateEmail
} from '../data/users.js';

const router = Router();

router
  .route('/register')
  .get((req, res) => {
    res.render('register', { title: 'Register' });
  })
  .post(async (req, res) => {
    const { firstName, lastName, username, email, password, confirmPassword } = req.body;
    const errors = [];

    try { validation.checkName(firstName, 'First name'); } catch (e) { errors.push(e.message); }
    try { validation.checkName(lastName, 'Last name'); } catch (e) { errors.push(e.message); }
    try { validation.checkUsername(username, 'Username'); } catch (e) { errors.push(e.message); }
    try { validation.checkEmail(email, 'Email'); } catch (e) { errors.push(e.message); }
    try { validation.checkPassword(password, 'Password'); } catch (e) { errors.push(e.message); }
    if (password !== confirmPassword) errors.push('Passwords do not match!');

    const keep = { firstName, lastName, username, email };

    if (errors.length > 0) {
      return res.status(400).render('register', { title: 'Register', errors, ...keep });
    }

    try {
      await createUser(firstName, lastName, username, email, password);
      return res.redirect('/login');
    } catch (e) {
      return res.status(400).render('register', {
        title: 'Register',
        errors: [e.message],
        ...keep
      });
    }
  });

router
  .route('/login')
  .get((req, res) => {
    res.render('login', { title: 'Log In' });
  })
  .post(async (req, res) => {
    const { identifier, password } = req.body;

    if (!identifier || typeof identifier !== 'string' || identifier.trim().length === 0 ||
        !password || typeof password !== 'string') {
      return res.status(400).render('login', {
        title: 'Log In',
        errors: ['Please enter your username/email and password.'],
        identifier
      });
    }

    try {
      const user = identifier.includes('@')
        ? await authenticateEmail(identifier, password)
        : await authenticateUsername(identifier, password);

      req.session.user = {
        _id: user._id.toString(),
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        email: user.email
      };
      return res.redirect('/profile');
    } catch (e) {
      return res.status(400).render('login', {
        title: 'Log In',
        errors: ['Invalid username/email or password.'],
        identifier
      });
    }
  });

router.get('/profile', (req, res) => {
  res.render('profile', { title: 'My Profile', user: req.session.user });
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('LostAndFoundSession');
    res.redirect('/');
  });
});

export default router;