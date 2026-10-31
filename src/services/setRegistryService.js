/**
 * Set Registry Service
 * Manages card set registries and tracking
 * Task 1259
 */

class SetRegistryService {
  constructor() {
    this.registries = new Map();
    this.userRegistries = new Map();
  }

  /**
   * Create a new set registry
   */
  createRegistry(userId, setName, sport, year, totalCards, description = '') {
    const registry = {
      id: `reg_${userId}_${setName}_${Date.now()}`,
      userId,
      setName,
      sport,
      year,
      totalCards,
      description,
      ownedCards: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      stats: {
        cardsOwned: 0,
        completionPercent: 0,
        totalValue: 0,
        avgGrade: 0,
        gpaScore: 0,
      },
    };

    this.registries.set(registry.id, registry);

    // Track user registries
    if (!this.userRegistries.has(userId)) {
      this.userRegistries.set(userId, []);
    }
    this.userRegistries.get(userId).push(registry.id);

    return registry;
  }

  /**
   * Add card to registry
   */
  addCardToRegistry(registryId, cardData) {
    const registry = this.registries.get(registryId);
    if (!registry) return null;

    // Check if card already exists
    if (registry.ownedCards.find(c => c.cardNumber === cardData.cardNumber)) {
      return null; // Card already in registry
    }

    registry.ownedCards.push({
      cardNumber: cardData.cardNumber,
      playerName: cardData.playerName,
      grade: cardData.grade || 'ungraded',
      price: cardData.price || 0,
      addedAt: new Date(),
    });

    this.updateRegistryStats(registry);
    registry.updatedAt = new Date();

    return registry;
  }

  /**
   * Remove card from registry
   */
  removeCardFromRegistry(registryId, cardNumber) {
    const registry = this.registries.get(registryId);
    if (!registry) return null;

    const index = registry.ownedCards.findIndex(c => c.cardNumber === cardNumber);
    if (index === -1) return null;

    registry.ownedCards.splice(index, 1);
    this.updateRegistryStats(registry);
    registry.updatedAt = new Date();

    return registry;
  }

  /**
   * Update registry statistics
   */
  updateRegistryStats(registry) {
    const cardsOwned = registry.ownedCards.length;
    const completionPercent = (cardsOwned / registry.totalCards) * 100;
    const totalValue = registry.ownedCards.reduce((sum, card) => sum + card.price, 0);

    // Calculate average grade
    const gradeMap = {
      'PSA 10': 10,
      'PSA 9': 9,
      'PSA 8': 8,
      'PSA 7': 7,
      'PSA 6': 6,
      'PSA 5': 5,
      'PSA 4': 4,
      'PSA 3': 3,
      'PSA 2': 2,
      'PSA 1': 1,
      'ungraded': 0,
    };

    let totalGrade = 0;
    let gradedCards = 0;

    registry.ownedCards.forEach(card => {
      const gradeValue = gradeMap[card.grade] || 0;
      if (gradeValue > 0) {
        totalGrade += gradeValue;
        gradedCards++;
      }
    });

    const avgGrade = gradedCards > 0 ? totalGrade / gradedCards : 0;
    const gpaScore = this.calculateGPA(registry.ownedCards);

    registry.stats = {
      cardsOwned,
      completionPercent: Math.round(completionPercent * 100) / 100,
      totalValue: Math.round(totalValue * 100) / 100,
      avgGrade: Math.round(avgGrade * 100) / 100,
      gpaScore: Math.round(gpaScore * 100) / 100,
    };
  }

  /**
   * Calculate GPA (Grade Point Average)
   */
  calculateGPA(cards) {
    const gradeMap = {
      'PSA 10': 10,
      'PSA 9': 9,
      'PSA 8': 8,
      'PSA 7': 7,
      'PSA 6': 6,
      'PSA 5': 5,
      'PSA 4': 4,
      'PSA 3': 3,
      'PSA 2': 2,
      'PSA 1': 1,
    };

    let totalGrade = 0;
    let gradedCards = 0;

    cards.forEach(card => {
      const gradeValue = gradeMap[card.grade];
      if (gradeValue !== undefined) {
        totalGrade += gradeValue;
        gradedCards++;
      }
    });

    return gradedCards > 0 ? totalGrade / gradedCards : 0;
  }

  /**
   * Get registry by ID
   */
  getRegistry(registryId) {
    return this.registries.get(registryId);
  }

  /**
   * Get user registries
   */
  getUserRegistries(userId) {
    const registryIds = this.userRegistries.get(userId) || [];
    return registryIds
      .map(id => this.registries.get(id))
      .filter(reg => reg !== undefined);
  }

  /**
   * Get registry progress
   */
  getRegistryProgress(registryId) {
    const registry = this.registries.get(registryId);
    if (!registry) return null;

    return {
      registryId,
      setName: registry.setName,
      totalCards: registry.totalCards,
      cardsOwned: registry.stats.cardsOwned,
      completionPercent: registry.stats.completionPercent,
      missingCards: registry.totalCards - registry.stats.cardsOwned,
      totalValue: registry.stats.totalValue,
      avgGrade: registry.stats.avgGrade,
      gpaScore: registry.stats.gpaScore,
    };
  }

  /**
   * Get missing cards
   */
  getMissingCards(registryId) {
    const registry = this.registries.get(registryId);
    if (!registry) return null;

    const ownedNumbers = new Set(registry.ownedCards.map(c => c.cardNumber));
    const missing = [];

    for (let i = 1; i <= registry.totalCards; i++) {
      if (!ownedNumbers.has(i)) {
        missing.push(i);
      }
    }

    return missing;
  }

  /**
   * Get registry cards
   */
  getRegistryCards(registryId) {
    const registry = this.registries.get(registryId);
    if (!registry) return null;

    return registry.ownedCards.map(card => ({
      ...card,
      registryId,
      setName: registry.setName,
    }));
  }

  /**
   * Get registry by card number
   */
  getCardInRegistry(registryId, cardNumber) {
    const registry = this.registries.get(registryId);
    if (!registry) return null;

    return registry.ownedCards.find(c => c.cardNumber === cardNumber);
  }

  /**
   * Update card in registry
   */
  updateCardInRegistry(registryId, cardNumber, updates) {
    const registry = this.registries.get(registryId);
    if (!registry) return null;

    const card = registry.ownedCards.find(c => c.cardNumber === cardNumber);
    if (!card) return null;

    Object.assign(card, updates);
    this.updateRegistryStats(registry);
    registry.updatedAt = new Date();

    return card;
  }

  /**
   * Get registries by sport
   */
  getRegistriesBySport(userId, sport) {
    return this.getUserRegistries(userId).filter(reg => reg.sport === sport);
  }

  /**
   * Get registries by year
   */
  getRegistriesByYear(userId, year) {
    return this.getUserRegistries(userId).filter(reg => reg.year === year);
  }

  /**
   * Compare registries
   */
  compareRegistries(registryIds) {
    return registryIds
      .map(id => this.getRegistryProgress(id))
      .filter(prog => prog !== null);
  }

  /**
   * Get registry statistics
   */
  getRegistryStats(registryId) {
    const registry = this.registries.get(registryId);
    if (!registry) return null;

    const gradeDistribution = {};
    registry.ownedCards.forEach(card => {
      if (!gradeDistribution[card.grade]) {
        gradeDistribution[card.grade] = 0;
      }
      gradeDistribution[card.grade]++;
    });

    return {
      registryId,
      setName: registry.setName,
      sport: registry.sport,
      year: registry.year,
      totalCards: registry.totalCards,
      cardsOwned: registry.stats.cardsOwned,
      completionPercent: registry.stats.completionPercent,
      totalValue: registry.stats.totalValue,
      avgValue: registry.stats.cardsOwned > 0 ? registry.stats.totalValue / registry.stats.cardsOwned : 0,
      avgGrade: registry.stats.avgGrade,
      gpaScore: registry.stats.gpaScore,
      gradeDistribution,
      createdAt: registry.createdAt,
      updatedAt: registry.updatedAt,
    };
  }

  /**
   * Export registry data
   */
  exportRegistryData(registryId) {
    const registry = this.registries.get(registryId);
    if (!registry) return null;

    return {
      registry: this.getRegistryStats(registryId),
      cards: this.getRegistryCards(registryId),
      missingCards: this.getMissingCards(registryId),
      exportedAt: new Date(),
    };
  }

  /**
   * Delete registry
   */
  deleteRegistry(registryId) {
    const registry = this.registries.get(registryId);
    if (!registry) return false;

    // Remove from user registries
    const userRegs = this.userRegistries.get(registry.userId);
    if (userRegs) {
      const index = userRegs.indexOf(registryId);
      if (index > -1) {
        userRegs.splice(index, 1);
      }
    }

    return this.registries.delete(registryId);
  }

  /**
   * Get user registry summary
   */
  getUserRegistrySummary(userId) {
    const registries = this.getUserRegistries(userId);

    return {
      userId,
      totalRegistries: registries.length,
      totalSets: registries.reduce((sum, reg) => sum + reg.totalCards, 0),
      totalCardsOwned: registries.reduce((sum, reg) => sum + reg.stats.cardsOwned, 0),
      totalValue: registries.reduce((sum, reg) => sum + reg.stats.totalValue, 0),
      avgCompletion: registries.length > 0
        ? registries.reduce((sum, reg) => sum + reg.stats.completionPercent, 0) / registries.length
        : 0,
      registries: registries.map(reg => this.getRegistryProgress(reg.id)),
    };
  }
}

export default new SetRegistryService();
