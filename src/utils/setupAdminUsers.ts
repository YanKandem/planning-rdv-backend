import User from '../models/User';

/**
 * Fonction utilitaire pour créer ou mettre à jour les utilisateurs admin et de test
 */
export async function setupAdminUsers() {
  try {
    console.log('🔧 Configuration des utilisateurs admin et de test...');

    // Configuration des utilisateurs par défaut
    const defaultUsers = [
      {
        email: 'admin.test@example.com',
        nom: 'Admin',
        prenom: 'Test',
        telephone: '0123456789',
        role: 'ADMIN',
        motDePasse: 'admin123',
        actif: true,
        emailVerifie: true
      },
      {
        email: 'admin@yangaexpress.com',
        nom: 'Admin',
        prenom: 'Principal',
        telephone: '0123456788',
        role: 'ADMIN',
        motDePasse: 'admin@2024!',
        actif: true,
        emailVerifie: true
      },
      {
        email: 'operateur.test@example.com',
        nom: 'Operateur',
        prenom: 'Test',
        telephone: '0123456790',
        role: 'OPERATEUR',
        motDePasse: 'password123',
        actif: true,
        emailVerifie: true
      },
      {
        email: 'client.test@example.com',
        nom: 'Client',
        prenom: 'Test',
        telephone: '0123456791',
        role: 'CLIENT',
        motDePasse: 'password123',
        actif: true,
        emailVerifie: true
      }
    ];

    for (const userData of defaultUsers) {
      // Vérifier si l'utilisateur existe déjà
      const existingUser = await User.findOne({ email: userData.email });

      if (existingUser) {
        // Mettre à jour les propriétés importantes
        let needsUpdate = false;
        const updates: any = {};

        if (existingUser.role !== userData.role) {
          updates.role = userData.role;
          needsUpdate = true;
        }

        if (!existingUser.actif) {
          updates.actif = true;
          needsUpdate = true;
        }

        if (!existingUser.emailVerifie) {
          updates.emailVerifie = true;
          needsUpdate = true;
        }

        if (needsUpdate) {
          await User.findByIdAndUpdate(existingUser._id, updates);
          console.log(`🔄 Utilisateur mis à jour: ${userData.email} (${userData.role})`);
        } else {
          console.log(`✓ Utilisateur déjà configuré: ${userData.email} (${userData.role})`);
        }
      } else {
        // Créer le nouvel utilisateur
        const newUser = new User(userData);
        await newUser.save();
        console.log(`✅ Nouvel utilisateur créé: ${userData.email} (${userData.role})`);
      }
    }

    console.log('✅ Configuration des utilisateurs terminée');
    return true;
  } catch (error) {
    console.error('❌ Erreur lors de la configuration des utilisateurs:', error);
    return false;
  }
}

/**
 * Fonction pour vérifier et réparer les droits admin
 */
export async function verifyAdminAccess() {
  try {
    const adminCount = await User.countDocuments({ 
      role: 'ADMIN', 
      actif: true 
    });

    if (adminCount === 0) {
      console.log('⚠️ Aucun admin actif trouvé, création d\'un admin par défaut...');
      await setupAdminUsers();
    } else {
      console.log(`✅ ${adminCount} admin(s) actif(s) trouvé(s)`);
    }

    return true;
  } catch (error) {
    console.error('❌ Erreur lors de la vérification des admins:', error);
    return false;
  }
}
