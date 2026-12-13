import userRoutes from './users.js';

const constructorMethod = (app) => {
  app.get('/', (req, res) => {
    res.render('home', { title: 'Lost and Found' });
  });

  app.use('/', userRoutes);

  app.use((req, res) => {
    res.status(404).render('error', {
      title: 'Not Found',
      error: 'Page not found'
    });
  });
};

export default constructorMethod;