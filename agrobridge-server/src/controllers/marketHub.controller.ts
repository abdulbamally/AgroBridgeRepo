import { Request, Response } from 'express';
import { RecommendationService } from "../services/recommendation.service";
import { CustomRequest } from '../middlewares/authenticateToken';


// controllers/marketHub.controller.ts
export class MarketHubController {
  private recommendationService: RecommendationService;
    prisma: any;

  constructor() {
    this.recommendationService = new RecommendationService();
  }

  async getTimeline(req: CustomRequest, res: Response) {
    try {
      const userId = req.user?.id; // From auth middleware
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      const { page = 1, limit = 20 } = req.query;

      const timeline = await this.recommendationService.getPersonalizedTimeline(
        userId, 
        parseInt(page as string), 
        parseInt(limit as string)
      );

      res.json(timeline);
    } catch (error) {
      res.status(500).json({ error: 'Failed to load timeline' });
    }
  }

  async trackProductView(req: Request, res: Response) {
    try {
      const { productId } = req.body;
      const userId = req.user?.id;

      await this.prisma.productView.create({
        data: {
          userId,
          productId,
          durationMs: req.body.durationMs
        }
      });

      // Update product views count
      await this.prisma.product.update({
        where: { id: productId },
        data: { viewsCount: { increment: 1 } }
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to track view' });
    }
  }

  async trackProductClick(req: Request, res: Response) {
    try {
      const { productId, action } = req.body;
      const userId = req.user?.id;

      await this.prisma.productClick.create({
        data: {
          userId,
          productId,
          action
        }
      });

      // Update product clicks count
      await this.prisma.product.update({
        where: { id: productId },
        data: { clicksCount: { increment: 1 } }
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to track click' });
    }
  }

  async saveSearch(req: Request, res: Response) {
    try {
      const { query, filters } = req.body;
      const userId = req.user?.id;

      await this.prisma.userSearch.create({
        data: {
          userId,
          query,
          results: filters // Store filter preferences
        }
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to save search' });
    }
  }

  async updatePreferences(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      const preferences = req.body;

      await this.prisma.userPreferences.upsert({
        where: { userId },
        update: preferences,
        create: { userId, ...preferences }
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update preferences' });
    }
  }
}