import express from 'express';
import { Request, Response } from 'express';
import { operateurOuAdmin } from '../middleware/auth';
import {
  creerCreneaux,
  obtenirCreneauxDisponibles,
  mettreAJourCreneau,
  supprimerCreneau
} from '../controllers/creneauxController';

const router = express.Router();

// Routes pour la gestion des créneaux par les opérateurs
router.post('/', operateurOuAdmin, creerCreneaux);
router.get('/', operateurOuAdmin, obtenirCreneauxDisponibles);
router.put('/:creneauId', operateurOuAdmin, mettreAJourCreneau);
router.delete('/:creneauId', operateurOuAdmin, supprimerCreneau);

export default router;
