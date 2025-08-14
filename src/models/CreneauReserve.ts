import mongoose, { Schema, Document } from 'mongoose';

export interface ICreneauReserve extends Document {
  typeRendezVous: mongoose.Types.ObjectId;
  dateHeure: Date;
  duree: number;
  statut: 'RESERVE' | 'CONFIRME' | 'ANNULE' | 'TERMINE';
  client?: mongoose.Types.ObjectId;
  informationsClient?: any; // Données du formulaire dynamique
  codeConfirmation: string;
  notes?: string;
  dateCreation: Date;
  dateModification: Date;
}

const creneauReserveSchema = new Schema<ICreneauReserve>({
  typeRendezVous: {
    type: Schema.Types.ObjectId,
    ref: 'TypeRendezVous',
    required: true
  },
  dateHeure: {
    type: Date,
    required: true
  },
  duree: {
    type: Number,
    required: true,
    min: 15
  },
  statut: {
    type: String,
    enum: ['RESERVE', 'CONFIRME', 'ANNULE', 'TERMINE'],
    default: 'RESERVE'
  },
  client: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  informationsClient: {
    type: Schema.Types.Mixed
  },
  codeConfirmation: {
    type: String,
    required: true,
    unique: true
  },
  notes: {
    type: String,
    maxlength: 1000
  }
}, {
  timestamps: { createdAt: 'dateCreation', updatedAt: 'dateModification' }
});

// Index pour améliorer les performances
creneauReserveSchema.index({ typeRendezVous: 1, dateHeure: 1 });
creneauReserveSchema.index({ dateHeure: 1, statut: 1 });
creneauReserveSchema.index({ client: 1, statut: 1 });
creneauReserveSchema.index({ codeConfirmation: 1 });

// Méthode pour générer un code de confirmation
creneauReserveSchema.statics.genererCodeConfirmation = function(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

export const CreneauReserve = mongoose.model<ICreneauReserve>('CreneauReserve', creneauReserveSchema);
export default CreneauReserve;
