import { Request, Response } from 'express';
import { TypeRendezVous } from '../models/TypeRendezVous';
import { IApiResponse } from '../types';

export class TypeRendezVousController {
  
  // Obtenir tous les types de rendez-vous
  public obtenirTous = async (req: Request, res: Response): Promise<void> => {
    try {
      console.log('🔍 Controller obtenirTous appelé');
      const types = await TypeRendezVous.find({ actif: true })
        .sort({ ordre: 1, nom: 1 });
      
      console.log('📋 Types trouvés:', types.length);
      console.log('📋 Premier type:', types[0] ? types[0].nom : 'Aucun');
      
      const response: IApiResponse = {
        success: true,
        message: 'Types de rendez-vous récupérés avec succès',
        data: types
      };
      
      console.log('📤 Réponse envoyée:', response);
      res.json(response);
    } catch (error: any) {
      console.error('Erreur lors de la récupération des types de RDV:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur interne du serveur',
        error: error.message
      });
    }
  };

  // Obtenir un type de rendez-vous par ID
  public obtenirParId = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const type = await TypeRendezVous.findById(id);
      
      if (!type) {
        res.status(404).json({
          success: false,
          message: 'Type de rendez-vous non trouvé'
        });
        return;
      }
      
      const response: IApiResponse = {
        success: true,
        message: 'Type de rendez-vous trouvé',
        data: type
      };
      
      res.json(response);
    } catch (error: any) {
      console.error('Erreur lors de la récupération du type de RDV:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur interne du serveur',
        error: error.message
      });
    }
  };

  // Créer un nouveau type de rendez-vous
  public creer = async (req: Request, res: Response): Promise<void> => {
    try {
      const typeData = req.body;
      
      // Vérifier si un type avec le même nom existe déjà
      const typeExistant = await TypeRendezVous.findOne({ nom: typeData.nom });
      if (typeExistant) {
        res.status(400).json({
          success: false,
          message: 'Un type de rendez-vous avec ce nom existe déjà'
        });
        return;
      }
      
      const nouveauType = new TypeRendezVous(typeData);
      await nouveauType.save();
      
      const response: IApiResponse = {
        success: true,
        message: 'Type de rendez-vous créé avec succès',
        data: nouveauType
      };
      
      res.status(201).json(response);
    } catch (error: any) {
      console.error('Erreur lors de la création du type de RDV:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur interne du serveur',
        error: error.message
      });
    }
  };

  // Mettre à jour un type de rendez-vous
  public mettreAJour = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      const type = await TypeRendezVous.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      );
      
      if (!type) {
        res.status(404).json({
          success: false,
          message: 'Type de rendez-vous non trouvé'
        });
        return;
      }
      
      const response: IApiResponse = {
        success: true,
        message: 'Type de rendez-vous mis à jour avec succès',
        data: type
      };
      
      res.json(response);
    } catch (error: any) {
      console.error('Erreur lors de la mise à jour du type de RDV:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur interne du serveur',
        error: error.message
      });
    }
  };

  // Supprimer un type de rendez-vous (soft delete)
  public supprimer = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      
      const type = await TypeRendezVous.findByIdAndUpdate(
        id,
        { actif: false },
        { new: true }
      );
      
      if (!type) {
        res.status(404).json({
          success: false,
          message: 'Type de rendez-vous non trouvé'
        });
        return;
      }
      
      const response: IApiResponse = {
        success: true,
        message: 'Type de rendez-vous supprimé avec succès',
        data: type
      };
      
      res.json(response);
    } catch (error: any) {
      console.error('Erreur lors de la suppression du type de RDV:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur interne du serveur',
        error: error.message
      });
    }
  };

  // Obtenir les types de rendez-vous disponibles pour les clients
  public obtenirDisponibles = async (req: Request, res: Response): Promise<void> => {
    try {
      const types = await TypeRendezVous.find({ 
        actif: true,
        visible: { $ne: false } // Inclut les documents sans le champ 'visible' et ceux avec visible: true
      }).sort({ ordre: 1, nom: 1 });
      
      const response: IApiResponse = {
        success: true,
        message: 'Types de rendez-vous disponibles récupérés',
        data: types
      };
      
      res.json(response);
    } catch (error: any) {
      console.error('Erreur lors de la récupération des types disponibles:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur interne du serveur',
        error: error.message
      });
    }
  };
}

export default new TypeRendezVousController();
