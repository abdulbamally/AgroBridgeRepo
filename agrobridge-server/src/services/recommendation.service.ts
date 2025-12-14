import prisma from "../utils/prisma";

// services/recommendation.service.ts
export class RecommendationService {
  private prisma = prisma;

  async getPersonalizedTimeline(userId: string, page: number = 1, limit: number = 20) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        UserPreferences: true,
        farmerProfile: true,
        businessProfile: true,
      }
    });

    if (!user) throw new Error('User not found');

    // Get recommendation scores for products
    const scoredProducts = await this.calculateProductScores(userId, user);

    // Apply filters and pagination
    const filteredProducts = await this.applyFilters(scoredProducts, user.UserPreferences);

    const startIndex = (page - 1) * limit;
    const paginatedProducts = filteredProducts.slice(startIndex, startIndex + limit);

    return {
      products: paginatedProducts,
      total: filteredProducts.length,
      page,
      totalPages: Math.ceil(filteredProducts.length / limit),
      recommendations: this.getRecommendationExplanation(scoredProducts)
    };
  }

  private async calculateProductScores(userId: string, user: any) {
    const [
      locationScore,
      categoryScore,
      behavioralScore,
      socialScore,
      freshnessScore
    ] = await Promise.all([
      this.calculateLocationScore(userId, user),
      this.calculateCategoryScore(userId),
      this.calculateBehavioralScore(userId),
      this.calculateSocialScore(userId),
      this.calculateFreshnessScore()
    ]);

    // Combine scores with weights
    const products = await this.prisma.product.findMany({
      where: {
        status: 'ACTIVE',
        expiresIn: { gt: new Date() }
      },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        productLocation: true,
        availability: true,
        createdAt: true,
        expiresIn: true,
        sellerRating: true,
        orderCount: true,
        category: true,
        quantity: true,
        unit: true,
        seller: {
          select: {
            id: true,
            firstName: true,
            surName: true,
            state: true,
            lga: true,
            address: true,
            rating: true,
            farmerProfile: {
              select: {
                farmState: true,
                farmLga: true,
                farmLocation: true,
              },
            },
            businessProfile: {
              select: {
                address: true,
              },
            },
          },
        },
        imageUrls: {
          select: {
            id: true,
          },
        },
      }
    });

    return products.map((product: { id: string; }) => {
      const baseScore = 1.0;

      const finalScore = (
        baseScore *
        (locationScore.get(product.id) ?? 0.1) *
        (categoryScore.get(product.id) ?? 0.1) *
        (behavioralScore.get(product.id) ?? 0.1) *
        (socialScore.get(product.id) ?? 0.1) *
        (freshnessScore.get(product.id) ?? 0.1)
      );

      return {
        ...product,
        recommendationScore: finalScore,
        scoreBreakdown: {
          location: locationScore.get(product.id) || 0.1,
          category: categoryScore.get(product.id) || 0.1,
          behavioral: behavioralScore.get(product.id) || 0.1,
          social: socialScore.get(product.id) || 0.1,
          freshness: freshnessScore.get(product.id) || 0.1
        }
      };
    });
  }

  private async calculateLocationScore(userId: string, user: any): Promise<Map<string, number>> {
    const scoreMap = new Map<string, number>();
    const userState = user.state || user.farmerProfile?.farmState;
    const userLGA = user.lga || user.farmerProfile?.farmLga;
    const userLocation = user.address || user.farmerProfile?.farmLocation || user.businessProfile?.address || '';

    const products = await this.prisma.product.findMany({
      where: { status: 'ACTIVE' },
      include: {
        seller: {
          select: {
            id: true,
            state: true,
            lga: true,
            address: true,
            farmerProfile: {
              select: {
                farmState: true,
                farmLga: true,
                farmLocation: true,
              },
            },
            businessProfile: {
              select: {
                address: true,
              },
            },
          },
        },
      },
    });

    for (const product of products) {
      let score = 0.1; // Default low score

      const sellerState = product.seller?.state || product.seller?.farmerProfile?.farmState;
      const sellerLGA = product.seller?.lga || product.seller?.farmerProfile?.farmLga;
      const sellerLocation = product.productLocation || product.seller?.address || product.seller?.farmerProfile?.farmLocation || product.seller?.businessProfile?.address || '';

      // Use productLocation as primary location source
      const productLocation = product.productLocation || '';

      // Same state bonus
      if (userState && sellerState && sellerState.toLowerCase() === userState.toLowerCase()) {
        score += 0.3;
      }

      // Same LGA bonus
      if (userLGA && sellerLGA && sellerLGA.toLowerCase() === userLGA.toLowerCase()) {
        score += 0.4;
      }

      // Nearby locations (check if product location contains user location or vice versa)
      if (this.isLocationSimilar(product.productLocation, userLocation)) {
        score += 0.2;
      }

      scoreMap.set(product.id, Math.min(score, 1.0));
    }

    return scoreMap;
  }

  private isLocationSimilar(productLocation: string, userLocation: string): boolean {
    if (!productLocation || !userLocation) return false;
    // Check if locations share common words (city, state names)
    const productWords = productLocation.toLowerCase().split(/[,\s]+/);
    const userWords = userLocation.toLowerCase().split(/[,\s]+/);
    return productWords.some(word => userWords.includes(word) && word.length > 2);
  }

  private async calculateCategoryScore(userId: string): Promise<Map<string, number>> {
    const scoreMap = new Map<string, number>();

    // Get user's category preferences from behavior
    const userCategories = await this.getUserPreferredCategories(userId);

    const products = await this.prisma.product.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, category: true }
    });

    for (const product of products) {
      const score = userCategories.has(product.category) ? 1.0 : 0.1;
      scoreMap.set(product.id, score);
    }

    return scoreMap;
  }

  private async calculateBehavioralScore(userId: string): Promise<Map<string, number>> {
    const scoreMap = new Map<string, number>();

    // Get user's recent behavior
    const [recentViews, recentSearches, savedProducts] = await Promise.all([
      this.prisma.productView.findMany({
        where: { userId },
        orderBy: { viewedAt: 'desc' },
        take: 50,
        include: { product: true }
      }),
      this.prisma.userSearch.findMany({
        where: { userId },
        orderBy: { searchedAt: 'desc' },
        take: 20
      }),
      this.prisma.savedProduct.findMany({
        where: { userId },
        include: { product: true }
      })
    ]);

    // Score based on viewed products' categories/sellers
    for (const view of recentViews) {
      const similarProducts = await this.getSimilarProducts(view.productId);
      similarProducts.forEach((p: { id: string; }) => {
        const currentScore = scoreMap.get(p.id) || 0;
        scoreMap.set(p.id, currentScore + 0.1);
      });
    }

    // Score based on search queries
    for (const search of recentSearches) {
      const keywordProducts = await this.getProductsByKeywords(search.query);
      keywordProducts.forEach((p: { id: string; }) => {
        const currentScore = scoreMap.get(p.id) || 0;
        scoreMap.set(p.id, currentScore + 0.05);
      });
    }

    // Boost saved products' similar items
    for (const saved of savedProducts) {
      const similarProducts = await this.getSimilarProducts(saved.productId);
      similarProducts.forEach((p: { id: string; }) => {
        const currentScore = scoreMap.get(p.id) || 0;
        scoreMap.set(p.id, currentScore + 0.2);
      });
    }

    // Normalize scores
    for (const [productId, score] of scoreMap.entries()) {
      scoreMap.set(productId, Math.min(score, 1.0));
    }

    return scoreMap;
  }

  private async calculateSocialScore(userId: string): Promise<Map<string, number>> {
    const scoreMap = new Map<string, number>();

    // Factors: seller rating, popularity, social proof
    const products = await this.prisma.product.findMany({
      where: { status: 'ACTIVE' },
      include: {
        seller: true,
        // You might want to add review/rating system
      }
    });

    for (const product of products) {
      let score = 0.1;

      // Seller rating boost
      if (product.seller.rating && product.seller.rating >= 4) {
        score += 0.3;
      }

      // Popularity boost (views/clicks)
      if (product.viewsCount > 100) {
        score += 0.2;
      }

      // Social proof (many saves/views recently)
      const recentEngagement = await this.prisma.productView.count({
        where: {
          productId: product.id,
          viewedAt: { gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
        }
      });

      if (recentEngagement > 10) {
        score += 0.2;
      }

      scoreMap.set(product.id, Math.min(score, 1.0));
    }

    return scoreMap;
  }

  private async calculateFreshnessScore(): Promise<Map<string, number>> {
    const scoreMap = new Map<string, number>();

    const products = await this.prisma.product.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, createdAt: true, expiresIn: true, boostUntil: true }
    });

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    for (const product of products) {
      let score = 0.1;

      // New products boost
      if (product.createdAt > oneWeekAgo) {
        score += 0.4;
      }

      // Expiring soon (urgency)
      const daysUntilExpiry = Math.ceil(
        (product.expiresIn.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)
      );
      if (daysUntilExpiry <= 3) {
        score += 0.3;
      }

      // Boosted products (paid promotion)
      if (product.boostUntil && product.boostUntil > now) {
        score += 0.5;
      }

      scoreMap.set(product.id, Math.min(score, 1.0));
    }

    return scoreMap;
  }

  private async getUserPreferredCategories(userId: string): Promise<Set<string>> {
    const preferredCategories = new Set<string>();

    // Get from explicit preferences
    const preferences = await this.prisma.userPreferences.findUnique({
      where: { userId }
    });

    if (preferences?.preferredCategories) {
      preferences.preferredCategories.forEach((cat: string) => preferredCategories.add(cat));
    }

    // Infer from behavior (last 30 days)
    const recentBehavior = await this.prisma.productView.findMany({
      where: {
        userId,
        viewedAt: { gt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      },
      include: { product: true }
    });

    // Count category occurrences
    const categoryCounts = new Map<string, number>();
    recentBehavior.forEach((view: { product: { category: string; }; }) => {
      const count = categoryCounts.get(view.product.category) || 0;
      categoryCounts.set(view.product.category, count + 1);
    });

    // Add top categories
    const topCategories = Array.from(categoryCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([category]) => category);

    topCategories.forEach(cat => preferredCategories.add(cat));

    return preferredCategories;
  }

  private async getSimilarProducts(productId: string, limit: number = 10) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product) return [];

    return this.prisma.product.findMany({
      where: {
        id: { not: productId },
        category: product.category,
        status: 'ACTIVE'
      },
      take: limit
    });
  }

  private async getProductsByKeywords(query: string, limit: number = 10) {
    return this.prisma.product.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { tags: { has: query } }
        ],
        status: 'ACTIVE'
      },
      take: limit
    });
  }

  private async applyFilters(scoredProducts: any[], preferences: any) {
    let filtered = scoredProducts;

    // Price range filter
    if (preferences?.priceRangeMin || preferences?.priceRangeMax) {
      filtered = filtered.filter(product => {
        const price = product.price;
        const min = preferences.priceRangeMin || 0;
        const max = preferences.priceRangeMax || Number.MAX_SAFE_INTEGER;
        return price >= min && price <= max;
      });
    }

    // Seller rating filter
    if (preferences?.sellerRatingMin) {
      filtered = filtered.filter(product =>
        !product.seller.rating || product.seller.rating >= preferences.sellerRatingMin
      );
    }

    return filtered.sort((a, b) => b.recommendationScore - a.recommendationScore);
  }

  private getRecommendationExplanation(scoredProducts: any[]) {
    const topProducts = scoredProducts.slice(0, 5);

    return topProducts.map(product => ({
      productId: product.id,
      productName: product.name,
      reasons: this.generateExplanation(product.scoreBreakdown)
    }));
  }

  private generateExplanation(breakdown: any): string[] {
    const reasons = [];

    if (breakdown.location > 0.7) reasons.push("Located near you");
    if (breakdown.category > 0.7) reasons.push("Matches your interests");
    if (breakdown.behavioral > 0.7) reasons.push("Based on your recent activity");
    if (breakdown.social > 0.7) reasons.push("Popular choice");
    if (breakdown.freshness > 0.7) reasons.push("Newly listed");

    return reasons.length > 0 ? reasons : ["Recommended for you"];
  }
}