import userRoutes from './users.js';
import nearbyRoutes from './nearby.js';
import matchingRoutes from './matching.js';
import searchRoutes from './search.js';

const constructorMethod = (app) => {
  app.get('/', (req, res) => {
    res.render('home', { title: 'Lost and Found' });
  });

  app.use('/', userRoutes);
  app.use('/nearby', nearbyRoutes);
  app.use('/matching', matchingRoutes);
  app.use('/search', searchRoutes);

  app.use((req, res) => {
    res.status(404).render('error', {
      title: 'Not Found',
      error: 'Page not found'
    });
  });
};

export default constructorMethod;