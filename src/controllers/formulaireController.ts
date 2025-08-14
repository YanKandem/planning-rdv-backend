import { Request, Response } from 'express';
import FormulaireDynamique from '../models/FormulaireDynamique';

interface ChampFormulaire {
  nom: string;
  type: 'text' | 'email' | 'tel' | 'date' | 'select' | 'textarea' | 'checkbox';
  label: string;
  obligatoire: boolean;
  options?: string[];
  placeholder?: string;
}

interface FormulaireData {
  nom: string;
  description?: string;
  typeRdvIds: string[];
  champs: ChampFormulaire[];
  actif: boolean;
}

// Créer un nouveau formulaire dynamique
export const creerFormulaire = async (req: Request, res: Response): Promise<void> => {
  try {
    const operateurId = req.user?.userId;
    const formulaireData: FormulaireData = req.body;

    if (!formulaireData.nom || !formulaireData.champs || formulaireData.champs.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Le nom du formulaire et au moins un champ sont requis'
      });
      return;
    }

    const nouveauFormulaire = new FormulaireDynamique({
      ...formulaireData,
      operateurId,
      dateCreation: new Date(),
      dateModification: new Date()
    });

    const formulaireSauvegarde = await nouveauFormulaire.save();

    res.status(201).json({
      success: true,
      message: 'Formulaire créé avec succès',
      data: formulaireSauvegarde
    });

  } catch (error) {
    console.error('Erreur lors de la création du formulaire:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur'
    });
  }
};

// Obtenir tous les formulaires d'un opérateur
export const obtenirFormulaires = async (req: Request, res: Response): Promise<void> => {
  try {
    const operateurId = req.user?.userId;
    const { typeRdvId, actif } = req.query;

    let filtres: any = { operateurId };

    if (typeRdvId) {
      filtres.typeRdvIds = { $in: [typeRdvId] };
    }

    if (actif !== undefined) {
      filtres.actif = actif === 'true';
    }

    const formulaires = await FormulaireDynamique.find(filtres)
      .sort({ dateCreation: -1 });

    res.json({
      success: true,
      data: formulaires,
      total: formulaires.length
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des formulaires:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur'
    });
  }
};

// Obtenir un formulaire par ID
export const obtenirFormulaireParId = async (req: Request, res: Response): Promise<void> => {
  try {
    const { formulaireId } = req.params;

    const formulaire = await FormulaireDynamique.findById(formulaireId);

    if (!formulaire) {
      res.status(404).json({
        success: false,
        message: 'Formulaire non trouvé'
      });
      return;
    }

    res.json({
      success: true,
      data: formulaire
    });

  } catch (error) {
    console.error('Erreur lors de la récupération du formulaire:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur'
    });
  }
};

// Mettre à jour un formulaire
export const mettreAJourFormulaire = async (req: Request, res: Response): Promise<void> => {
  try {
    const { formulaireId } = req.params;
    const operateurId = req.user?.userId;
    const updateData: Partial<FormulaireData> = req.body;

    const formulaire = await FormulaireDynamique.findOne({
      _id: formulaireId,
      operateurId
    });

    if (!formulaire) {
      res.status(404).json({
        success: false,
        message: 'Formulaire non trouvé ou accès non autorisé'
      });
      return;
    }

    Object.assign(formulaire, updateData, {
      dateModification: new Date()
    });

    const formulaireMisAJour = await formulaire.save();

    res.json({
      success: true,
      message: 'Formulaire mis à jour avec succès',
      data: formulaireMisAJour
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour du formulaire:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur'
    });
  }
};

// Supprimer un formulaire
export const supprimerFormulaire = async (req: Request, res: Response): Promise<void> => {
  try {
    const { formulaireId } = req.params;
    const operateurId = req.user?.userId;

    const formulaire = await FormulaireDynamique.findOneAndDelete({
      _id: formulaireId,
      operateurId
    });

    if (!formulaire) {
      res.status(404).json({
        success: false,
        message: 'Formulaire non trouvé ou accès non autorisé'
      });
      return;
    }

    res.json({
      success: true,
      message: 'Formulaire supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur lors de la suppression du formulaire:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur'
    });
  }
};

// Activer/Désactiver un formulaire
export const basculerStatutFormulaire = async (req: Request, res: Response): Promise<void> => {
  try {
    const { formulaireId } = req.params;
    const operateurId = req.user?.userId;
    const { actif } = req.body;

    const formulaire = await FormulaireDynamique.findOne({
      _id: formulaireId,
      operateurId
    });

    if (!formulaire) {
      res.status(404).json({
        success: false,
        message: 'Formulaire non trouvé ou accès non autorisé'
      });
      return;
    }

    formulaire.actif = actif;
    formulaire.dateModification = new Date();

    const formulaireMisAJour = await formulaire.save();

    res.json({
      success: true,
      message: `Formulaire ${actif ? 'activé' : 'désactivé'} avec succès`,
      data: formulaireMisAJour
    });

  } catch (error) {
    console.error('Erreur lors de la modification du statut du formulaire:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur'
    });
  }
};

// Obtenir le formulaire associé à un type de rendez-vous
export const obtenirFormulaireParTypeRdv = async (req: Request, res: Response): Promise<void> => {
  try {
    const { typeRdvId } = req.params;

    const formulaire = await FormulaireDynamique.findOne({
      typeRdvIds: { $in: [typeRdvId] },
      actif: true
    });

    if (!formulaire) {
      res.status(404).json({
        success: false,
        message: 'Aucun formulaire actif trouvé pour ce type de rendez-vous'
      });
      return;
    }

    res.json({
      success: true,
      data: formulaire
    });

  } catch (error) {
    console.error('Erreur lors de la récupération du formulaire par type RDV:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur'
    });
  }
};
