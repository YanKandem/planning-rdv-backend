import express from 'express';

const router = express.Router();

/**
 * @swagger
 * /api/formulaires:
 *   get:
 *     tags: [Formulaires]
 *     summary: Récupérer tous les formulaires
 *     description: Obtenir la liste de tous les formulaires dynamiques disponibles
 *     responses:
 *       200:
 *         description: Liste des formulaires récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Erreur serveur
 */
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Routes formulaires disponibles',
    data: []
  });
});

export default router;