import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import compression from 'compression';

// Import des routes
import authRoutes from './routes/auth';
import rendezVousRoutes from './routes/rendezVous';
import typesRendezVousRoutes from './routes/typesRendezVous';
import formulairesRoutes from './routes/formulaires';
import creneauxRoutes from './routes/creneaux';
import operateursRoutes from './routes/operateurs';
import notificationsRoutes from './routes/notifications';
import adminRoutes from './routes/admin';
import operateurTypesRdvRoutes from './routes/operateurTypesRdv';
import operateurClientsRoutes from './routes/operateurClients';
import operateurCreneauxRoutes from './routes/operateurCreneaux';
import { connectDB } from './config/database';
import { setupSwagger } from './config/swagger';
import { setupAdminUsers, verifyAdminAccess } from './utils/setupAdminUsers';

// Chargement des variables d'environnement (le plus tôt possible)
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PROD = NODE_ENV === 'production';

// ⚠️ Indispensable derrière Nginx pour X-Forwarded-Proto / IP / cookies secure
app.set('trust proxy', 1);

// -----------------------------
// CORS
// -----------------------------
/**
 * Recommandé : définir CORS_ORIGIN en prod comme liste CSV :
 * CORS_ORIGIN="https://aplanning.eu,https://admin.aplanning.eu,https://operator.aplanning.eu"
 * (⚠️ ne mets pas l’API elle-même ici)
 */
const envOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

// Origines “dev” par défaut
const defaultDevOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

// Tu avais aussi ces IP/DNS — garde-les si nécessaires
const extraOrigins = [
  'http://178.16.130.185',
  'https://aplanning.eu',
  'http://rdv.yangaexpress.com',
  'https://rdv.yangaexpress.com',
  'http://147.93.54.21',
  'https://147.93.54.21',
  process.env.FRONTEND_URL,            // ⚠️ Ne pas mettre https://api.aplanning.eu ici
  process.env.FRONTEND_OPERATOR_URL,
  process.env.FRONTEND_ADMIN_URL,
].filter((o): o is string => Boolean(o));

const allowedOrigins = Array.from(new Set([
  ...envOrigins,
  ...(IS_PROD ? [] : defaultDevOrigins),
  ...extraOrigins,
]));

const corsOptions: cors.CorsOptions = {
  origin(origin, cb) {
    if (!origin) return cb(null, true); // Postman / curl
    if (allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
};

app.use(cors(corsOptions));

// -----------------------------
// Helmet (sécurité HTTP)
// -----------------------------
/**
 * - En prod derrière HTTPS → HSTS activé (forcé via Nginx)
 * - Swagger a souvent besoin d’assouplir CSP/COEP/COOP
 */
app.use(helmet({
  contentSecurityPolicy: false,       // Swagger
  crossOriginEmbedderPolicy: false,   // Swagger
  crossOriginOpenerPolicy: false,     // Swagger
  originAgentCluster: IS_PROD,        // ok en prod
  hsts: IS_PROD ? { maxAge: 15552000, includeSubDomains: false, preload: false } : false,
}));

// -----------------------------
// Middlewares communs
// -----------------------------
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// -----------------------------
// Status / racine
// -----------------------------
app.get('/', (_req, res) => {
  res.json({
    message: '🗓️ API Planning RDV - Serveur opérationnel',
    version: '1.0.0',
    documentation: '/api-docs',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      admin: '/api/admin',
      rendezVous: '/api/rdv',
      typeRdv: '/api/types-rdv',
      operatorTypeRdv: '/api/operateur/types-rdv',
      operatorClients: '/api/operateur/clients',
      operatorCreneaux: '/api/operateur/creneaux',
      formulaires: '/api/formulaires',
      operateurs: '/api/operateurs',
      notifications: '/api/notifications',
      creneaux: '/api/creneaux'
    },
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Swagger
setupSwagger(app);

// Healthcheck (aligne compose/nginx sur /api/health ; conserve /health pour compat)
const healthHandler = (_req: express.Request, res: express.Response) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: {
      status: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      host: (mongoose.connection as any).host || 'N/A'
    }
  });
};
app.get('/api/health', healthHandler);
app.get('/health', healthHandler);

// -----------------------------
// Routes API
// -----------------------------
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/rdv', rendezVousRoutes);
app.use('/api/types-rdv', typesRendezVousRoutes);
app.use('/api/operateur/types-rdv', operateurTypesRdvRoutes);
app.use('/api/operateur/clients', operateurClientsRoutes);
app.use('/api/operateur/creneaux', operateurCreneauxRoutes);
app.use('/api/formulaires', formulairesRoutes);
app.use('/api/operateurs', operateursRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api', creneauxRoutes);

// -----------------------------
// Erreurs & 404
// -----------------------------
app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('❌ Erreur serveur:', error);
  res.status(500).json({
    success: false,
    message: 'Erreur interne du serveur',
    error: NODE_ENV === 'development' ? error?.message : 'Une erreur est survenue'
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} non trouvée`,
    availableEndpoints: [
      'GET /',
      'GET /api/health',
      'GET /health',
      'GET /api/auth',
      'GET /api/admin',
      'GET /api/rdv',
      'GET /api/types-rdv',
      'GET /api/operateur/types-rdv',
      'GET /api/operateur/clients',
      'GET /api/formulaires',
      'GET /api/operateurs',
      'GET /api/notifications',
      'GET /api/creneaux'
    ]
  });
});

// -----------------------------
// Boot
// -----------------------------
const startServer = async () => {
  await connectDB();           // Assure-toi que ça lit bien MONGODB_URI
  await verifyAdminAccess();

  app.listen(PORT, () => {
    const publicBase = process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`;
    console.log(`🚀 Serveur démarré (NODE_ENV=${NODE_ENV}) sur le port ${PORT}`);
    console.log(`📡 Base publique: ${publicBase}`);
    console.log(`🌐 CORS autorisés:`, allowedOrigins);
    console.log(`🗄️ MongoDB: ${mongoose.connection.readyState === 1 ? 'Connecté' : 'Déconnecté'}`);
  });
};

startServer().catch((e) => {
  console.error('⛔ Impossible de démarrer le serveur', e);
  process.exit(1);
});

export default app;
