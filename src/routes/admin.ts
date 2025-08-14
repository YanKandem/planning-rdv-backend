import express from 'express';
import { Request, Response } from 'express';
import { authentification, adminSeulement } from '../middleware/auth';
import User from '../models/User';

const router = express.Router();

// Middleware : authentification et droits admin pour toutes les routes
router.use(authentification);
router.use(adminSeulement);

// GET /api/admin/utilisateurs - Récupérer tous les utilisateurs
router.get('/utilisateurs', async (req: Request, res: Response): Promise<void> => {
  try {
    const utilisateurs = await User.find()
      .select('-motDePasse') // Exclure le mot de passe
      .sort({ dateCreation: -1 });

    res.status(200).json({
      success: true,
      data: utilisateurs,
      message: 'Utilisateurs récupérés avec succès'
    });
  } catch (error) {
    console.error('Erreur récupération utilisateurs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs',
      error: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
});

// POST /api/admin/utilisateurs - Créer un nouvel utilisateur
router.post('/utilisateurs', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, nom, prenom, telephone, role, motDePasse, actif = true } = req.body;

    // Vérifier si l'utilisateur existe déjà
    const utilisateurExistant = await User.findOne({ email });
    if (utilisateurExistant) {
      res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cet email existe déjà'
      });
      return;
    }

    // Créer le nouvel utilisateur
    const nouvelUtilisateur = new User({
      email,
      nom,
      prenom,
      telephone,
      role,
      motDePasse, // Utiliser motDePasse au lieu de password
      actif,
      emailVerifie: true // Admin peut créer des comptes vérifiés
    });

    await nouvelUtilisateur.save();

    // Retourner sans le mot de passe
    const utilisateurResponse = await User.findById(nouvelUtilisateur._id).select('-motDePasse');

    res.status(201).json({
      success: true,
      data: utilisateurResponse,
      message: 'Utilisateur créé avec succès'
    });
  } catch (error) {
    console.error('Erreur création utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de l\'utilisateur',
      error: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
});

// PUT /api/admin/utilisateurs/:id/statut - Modifier le statut d'un utilisateur
router.put('/utilisateurs/:id/statut', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { actif } = req.body;

    const utilisateur = await User.findByIdAndUpdate(
      id,
      { actif },
      { new: true }
    ).select('-motDePasse');

    if (!utilisateur) {
      res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: utilisateur,
      message: `Utilisateur ${actif ? 'activé' : 'désactivé'} avec succès`
    });
  } catch (error) {
    console.error('Erreur modification statut:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification du statut',
      error: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
});

// DELETE /api/admin/utilisateurs/:id - Supprimer un utilisateur
router.delete('/utilisateurs/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Empêcher la suppression de son propre compte
    if (req.user?.userId === id) {
      res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas supprimer votre propre compte'
      });
      return;
    }

    const utilisateur = await User.findByIdAndDelete(id);

    if (!utilisateur) {
      res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Utilisateur supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur suppression utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l\'utilisateur',
      error: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
});

// GET /api/admin/stats - Statistiques administrateur
router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const [
      totalUtilisateurs,
      utilisateursActifs,
      admins,
      operateurs,
      clients
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ actif: true }),
      User.countDocuments({ role: 'ADMIN' }),
      User.countDocuments({ role: 'OPERATEUR' }),
      User.countDocuments({ role: 'CLIENT' })
    ]);

    res.status(200).json({
      success: true,
      data: {
        utilisateurs: {
          total: totalUtilisateurs,
          actifs: utilisateursActifs,
          inactifs: totalUtilisateurs - utilisateursActifs
        },
        roles: {
          admins,
          operateurs,
          clients
        }
      },
      message: 'Statistiques récupérées avec succès'
    });
  } catch (error) {
    console.error('Erreur statistiques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques',
      error: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
});

export default router;
