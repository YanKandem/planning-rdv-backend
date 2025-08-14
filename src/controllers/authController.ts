import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User';
import { IApiResponse, IJWTPayload } from '../types';
import { AppError } from '../middleware/errorHandler';

class AuthController {
  // Générer un token JWT
  private generateToken(payload: IJWTPayload): string {
    const secret = process.env.JWT_SECRET || 'default-secret';
    const expiration = process.env.JWT_EXPIRE || '24h';
    return jwt.sign(payload, secret, { expiresIn: expiration as any });
  }

  // Générer un refresh token
  private generateRefreshToken(payload: IJWTPayload): string {
    const secret = process.env.JWT_REFRESH_SECRET || 'default-refresh-secret';
    const expiration = process.env.JWT_REFRESH_EXPIRE || '7d';
    return jwt.sign(payload, secret, { expiresIn: expiration as any });
  }

  // Inscription
  public register = async (req: Request, res: Response): Promise<void> => {
    const { email, nom, prenom, telephone, motDePasse, role } = req.body;

    // Vérifier si l'utilisateur existe déjà
    const utilisateurExistant = await User.findOne({ email });
    if (utilisateurExistant) {
      throw new AppError('Un compte avec cet email existe déjà', 400);
    }

    // Créer le nouvel utilisateur
    const nouvelUtilisateur = await User.create({
      email,
      nom,
      prenom,
      telephone,
      motDePasse,
      role: role || 'CLIENT'
    });

    // Générer les tokens
    const payload: IJWTPayload = {
      userId: nouvelUtilisateur._id,
      email: nouvelUtilisateur.email,
      role: nouvelUtilisateur.role
    };

    const token = this.generateToken(payload);
    const refreshToken = this.generateRefreshToken(payload);

    const response: IApiResponse = {
      success: true,
      message: 'Compte créé avec succès',
      data: {
        user: nouvelUtilisateur,
        token,
        refreshToken
      }
    };

    res.status(201).json(response);
  };

  // Connexion
  public login = async (req: Request, res: Response): Promise<void> => {
    const { email, motDePasse, password } = req.body;
    const passwordToUse = motDePasse || password; // Accepter les deux formats

    // Validation des champs requis
    if (!email || !passwordToUse) {
      throw new AppError('Email et mot de passe obligatoires', 400);
    }

    // Trouver l'utilisateur avec le mot de passe
    const utilisateur = await User.findOne({ email }).select('+motDePasse');
    if (!utilisateur) {
      throw new AppError('Email ou mot de passe incorrect', 401);
    }

    // Vérifier le mot de passe
    const motDePasseCorrect = await utilisateur.comparerMotDePasse(passwordToUse);
    if (!motDePasseCorrect) {
      throw new AppError('Email ou mot de passe incorrect', 401);
    }

    // Vérifier si le compte est actif
    if (!utilisateur.actif) {
      throw new AppError('Compte désactivé. Contactez l\'administrateur', 401);
    }

    // Mettre à jour le dernier login
    await utilisateur.mettreAJourDernierLogin();

    // Générer les tokens
    const payload: IJWTPayload = {
      userId: utilisateur._id,
      email: utilisateur.email,
      role: utilisateur.role
    };

    const token = this.generateToken(payload);
    const refreshToken = this.generateRefreshToken(payload);

    // Retirer le mot de passe de la réponse
    utilisateur.motDePasse = undefined as any;

    const response: IApiResponse = {
      success: true,
      message: 'Connexion réussie',
      data: {
        user: utilisateur,
        token,
        refreshToken
      }
    };

    res.status(200).json(response);
  };

  // Rafraîchir le token
  public refreshToken = async (req: Request, res: Response): Promise<void> => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new AppError('Refresh token manquant', 400);
    }

    try {
      // Vérifier le refresh token
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as IJWTPayload;
      
      // Vérifier que l'utilisateur existe toujours
      const utilisateur = await User.findById(decoded.userId);
      if (!utilisateur || !utilisateur.actif) {
        throw new AppError('Utilisateur non trouvé ou désactivé', 401);
      }

      // Générer de nouveaux tokens
      const payload: IJWTPayload = {
        userId: utilisateur._id,
        email: utilisateur.email,
        role: utilisateur.role
      };

      const newToken = this.generateToken(payload);
      const newRefreshToken = this.generateRefreshToken(payload);

      const response: IApiResponse = {
        success: true,
        message: 'Token rafraîchi avec succès',
        data: {
          token: newToken,
          refreshToken: newRefreshToken
        }
      };

      res.status(200).json(response);
    } catch (error) {
      throw new AppError('Refresh token invalide', 401);
    }
  };

  // Mot de passe oublié
  public forgotPassword = async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;

    const utilisateur = await User.findOne({ email });
    if (!utilisateur) {
      throw new AppError('Aucun compte trouvé avec cet email', 404);
    }

    // Générer un token de reset
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Sauvegarder le token avec expiration (10 minutes)
    utilisateur.tokenResetMotDePasse = hashedToken;
    utilisateur.dateExpirationTokenReset = new Date(Date.now() + 10 * 60 * 1000);
    await utilisateur.save();

    // TODO: Envoyer l'email avec le token
    console.log(`Token de reset pour ${email}: ${resetToken}`);

    const response: IApiResponse = {
      success: true,
      message: 'Instructions envoyées par email'
    };

    res.status(200).json(response);
  };

  // Réinitialiser le mot de passe
  public resetPassword = async (req: Request, res: Response): Promise<void> => {
    const { token, nouveauMotDePasse } = req.body;

    // Hasher le token reçu
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Trouver l'utilisateur avec le token valide
    const utilisateur = await User.findOne({
      tokenResetMotDePasse: hashedToken,
      dateExpirationTokenReset: { $gt: Date.now() }
    });

    if (!utilisateur) {
      throw new AppError('Token invalide ou expiré', 400);
    }

    // Mettre à jour le mot de passe
    utilisateur.motDePasse = nouveauMotDePasse;
    utilisateur.tokenResetMotDePasse = undefined;
    utilisateur.dateExpirationTokenReset = undefined;
    await utilisateur.save();

    const response: IApiResponse = {
      success: true,
      message: 'Mot de passe réinitialisé avec succès'
    };

    res.status(200).json(response);
  };

  // Vérifier l'email
  public verifyEmail = async (req: Request, res: Response): Promise<void> => {
    const { token } = req.params;

    const utilisateur = await User.findOne({ tokenVerificationEmail: token });
    if (!utilisateur) {
      throw new AppError('Token de vérification invalide', 400);
    }

    utilisateur.emailVerifie = true;
    utilisateur.tokenVerificationEmail = undefined;
    await utilisateur.save();

    const response: IApiResponse = {
      success: true,
      message: 'Email vérifié avec succès'
    };

    res.status(200).json(response);
  };

  // Déconnexion (côté client principalement)
  public logout = async (req: Request, res: Response): Promise<void> => {
    // En JWT, la déconnexion se fait côté client en supprimant le token
    // Ici on peut logger l'action ou invalider le token dans une blacklist
    
    const response: IApiResponse = {
      success: true,
      message: 'Déconnexion réussie'
    };

    res.status(200).json(response);
  };

  // Obtenir l'utilisateur actuel
  public getCurrentUser = async (req: Request, res: Response): Promise<void> => {
    // TODO: Implémenter après avoir créé le middleware d'authentification
    const response: IApiResponse = {
      success: true,
      message: 'Utilisateur récupéré',
      data: { user: null } // Sera implémenté avec le middleware auth
    };

    res.status(200).json(response);
  };

  // Mettre à jour le profil
  public updateProfile = async (req: Request, res: Response): Promise<void> => {
    // TODO: Implémenter après avoir créé le middleware d'authentification
    const response: IApiResponse = {
      success: true,
      message: 'Profil mis à jour'
    };

    res.status(200).json(response);
  };

  // Changer le mot de passe
  public changePassword = async (req: Request, res: Response): Promise<void> => {
    // TODO: Implémenter après avoir créé le middleware d'authentification
    const response: IApiResponse = {
      success: true,
      message: 'Mot de passe modifié'
    };

    res.status(200).json(response);
  };
}

export const authController = new AuthController();
