// src/routes/creneaux.ts
import { Router } from 'express';
import * as CC from '../controllers/creneauxController';
import { authentification, adminSeulement } from '../middleware/auth';
import { creerRendezVous } from '../controllers/rendezVousController';

console.log('[debug] creneauxController keys:', Object.keys(CC), 'defaultKeys:', (CC as any)?.default && Object.keys((CC as any).default));

const {
  creerCreneaux,
  obtenirCreneauxDisponibles,
  mettreAJourCreneau,
  supprimerCreneau,
} = CC as any;

function assertFn(fn: any, name: string) {
  if (typeof fn !== 'function') {
    console.error(`[boot] Handler ${name} is not a function:`, { typeof: typeof fn });
    throw new TypeError(`Handler ${name} must be a function`);
  }
}

assertFn(creerRendezVous, 'creerRendezVous');
assertFn(creerCreneaux, 'creerCreneaux');
assertFn(obtenirCreneauxDisponibles, 'obtenirCreneauxDisponibles');
assertFn(mettreAJourCreneau, 'mettreAJourCreneau');
assertFn(supprimerCreneau, 'supprimerCreneau');

const router = Router();

// chemins finaux montés sous /api
router.get('/creneaux/disponibles', obtenirCreneauxDisponibles);
router.post('/creneaux/reserver', creerRendezVous);

// admin
router.post('/admin/creneaux', authentification, adminSeulement, creerCreneaux);
router.put('/admin/creneaux/:id', authentification, adminSeulement, mettreAJourCreneau);
router.delete('/admin/creneaux/:id', authentification, adminSeulement, supprimerCreneau);

export default router;
