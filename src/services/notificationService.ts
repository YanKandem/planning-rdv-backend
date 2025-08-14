import nodemailer from 'nodemailer';

// Configuration email (exemple avec Gmail)
const emailTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASSWORD || 'your-app-password'
  }
});

// Simulation SMS (remplace Twilio pour éviter les dépendances)
interface SMSConfig {
  accountSid: string;
  authToken: string;
  phoneNumber: string;
}

// Templates d'emails
const emailTemplates = {
  'appointment-confirmation': {
    subject: 'Confirmation de votre rendez-vous',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Confirmation de rendez-vous</h2>
        <p>Bonjour {{clientName}},</p>
        <p>Votre rendez-vous a été confirmé avec les détails suivants :</p>
        <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Service :</strong> {{serviceName}}</p>
          <p><strong>Date :</strong> {{date}}</p>
          <p><strong>Heure :</strong> {{time}}</p>
          <p><strong>Durée :</strong> {{duration}} minutes</p>
          <p><strong>Avec :</strong> {{operatorName}}</p>
          <p><strong>Lieu :</strong> {{location}}</p>
        </div>
        <p>Nous vous remercions de votre confiance.</p>
        <p>L'équipe RDV Manager</p>
      </div>
    `
  },
  'appointment-cancellation': {
    subject: 'Annulation de votre rendez-vous',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Annulation de rendez-vous</h2>
        <p>Bonjour {{clientName}},</p>
        <p>Nous vous informons que votre rendez-vous a été annulé :</p>
        <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
          <p><strong>Service :</strong> {{serviceName}}</p>
          <p><strong>Date :</strong> {{date}}</p>
          <p><strong>Heure :</strong> {{time}}</p>
          <p><strong>Avec :</strong> {{operatorName}}</p>
          <p><strong>Raison :</strong> {{reason}}</p>
        </div>
        <p>Nous nous excusons pour la gêne occasionnée.</p>
        <p>N'hésitez pas à reprendre rendez-vous à votre convenance.</p>
        <p>L'équipe RDV Manager</p>
      </div>
    `
  },
  'appointment-reminder': {
    subject: 'Rappel de votre rendez-vous',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #059669;">Rappel de rendez-vous</h2>
        <p>Bonjour {{clientName}},</p>
        <p>Nous vous rappelons votre rendez-vous prévu :</p>
        <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #059669;">
          <p><strong>Service :</strong> {{serviceName}}</p>
          <p><strong>Date :</strong> {{date}}</p>
          <p><strong>Heure :</strong> {{time}}</p>
          <p><strong>Avec :</strong> {{operatorName}}</p>
          <p><strong>Lieu :</strong> {{location}}</p>
        </div>
        <p>Nous vous attendons avec plaisir.</p>
        <p>L'équipe RDV Manager</p>
      </div>
    `
  },
  'test-email': {
    subject: 'Test de notification email',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Test de notification</h2>
        <p>Bonjour {{userName}},</p>
        <p>Ceci est un email de test pour vérifier le bon fonctionnement du système de notifications.</p>
        <p>Si vous recevez ce message, le service email fonctionne correctement.</p>
        <p>L'équipe RDV Manager</p>
      </div>
    `
  }
};

// Fonction pour remplacer les variables dans les templates
function replaceTemplateVariables(template: string, data: Record<string, any>): string {
  let result = template;
  for (const [key, value] of Object.entries(data)) {
    const regex = new RegExp(`{{${key}}}`, 'g');
    result = result.replace(regex, String(value));
  }
  return result;
}

// Envoyer un email
export async function sendEmail(
  to: string, 
  subject: string, 
  templateName: string, 
  data: Record<string, any> = {}
): Promise<boolean> {
  try {
    const template = emailTemplates[templateName as keyof typeof emailTemplates];
    if (!template) {
      console.error(`Template email introuvable: ${templateName}`);
      return false;
    }

    const html = replaceTemplateVariables(template.html, data);
    const finalSubject = replaceTemplateVariables(subject || template.subject, data);

    const mailOptions = {
      from: process.env.EMAIL_USER || 'noreply@rdvmanager.com',
      to,
      subject: finalSubject,
      html
    };

    await emailTransporter.sendMail(mailOptions);
    console.log(`Email envoyé avec succès à ${to}`);
    return true;
  } catch (error) {
    console.error('Erreur envoi email:', error);
    return false;
  }
}

// Envoyer un SMS
export async function sendSMS(to: string, message: string): Promise<boolean> {
  try {
    // Simulation SMS pour éviter les dépendances externes
    console.log('SMS simulé envoyé:', { to, message, timestamp: new Date().toISOString() });
    
    // Dans un vrai projet, vous utiliseriez Twilio ou un autre service:
    // const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    // await twilioClient.messages.create({
    //   body: message,
    //   from: process.env.TWILIO_PHONE_NUMBER,
    //   to
    // });

    return true;
  } catch (error) {
    console.error('Erreur envoi SMS:', error);
    return false;
  }
}

// Tester la configuration email
export async function testEmailConfiguration(): Promise<boolean> {
  try {
    await emailTransporter.verify();
    console.log('Configuration email valide');
    return true;
  } catch (error) {
    console.error('Configuration email invalide:', error);
    return false;
  }
}

// Tester la configuration SMS
export async function testSMSConfiguration(): Promise<boolean> {
  try {
    console.log('Test SMS simulé - Configuration valide');
    
    // Dans un vrai projet avec Twilio:
    // if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
    //   console.log('Configuration SMS simulée (variables d\'environnement manquantes)');
    //   return true;
    // }
    // await twilioClient.api.accounts.list({ limit: 1 });
    
    return true;
  } catch (error) {
    console.error('Configuration SMS invalide:', error);
    return false;
  }
}
