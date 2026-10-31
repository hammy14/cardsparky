/**
 * Investment Alerts Service
 * Manages price alerts, portfolio alerts, and market alerts
 * Task 1258
 */

class InvestmentAlertService {
  constructor() {
    this.alerts = new Map();
    this.alertHistory = [];
    this.triggeredAlerts = [];
  }

  /**
   * Create price alert
   */
  createPriceAlert(userId, cardId, cardName, alertType, targetPrice, currentPrice) {
    const alert = {
      id: `alert_${userId}_${cardId}_${Date.now()}`,
      userId,
      cardId,
      cardName,
      alertType, // 'price_above', 'price_below', 'price_change_percent'
      targetPrice,
      currentPrice,
      status: 'active',
      createdAt: new Date(),
      triggeredAt: null,
      notificationSent: false,
    };

    this.alerts.set(alert.id, alert);
    return alert;
  }

  /**
   * Create portfolio alert
   */
  createPortfolioAlert(userId, portfolioId, alertType, targetValue, currentValue) {
    const alert = {
      id: `alert_${userId}_${portfolioId}_${Date.now()}`,
      userId,
      portfolioId,
      alertType, // 'portfolio_value_above', 'portfolio_value_below', 'portfolio_gain_loss'
      targetValue,
      currentValue,
      status: 'active',
      createdAt: new Date(),
      triggeredAt: null,
      notificationSent: false,
    };

    this.alerts.set(alert.id, alert);
    return alert;
  }

  /**
   * Create market alert
   */
  createMarketAlert(userId, alertType, parameters) {
    const alert = {
      id: `alert_${userId}_market_${Date.now()}`,
      userId,
      alertType, // 'market_crash', 'market_surge', 'volatility_high', 'volume_spike'
      parameters,
      status: 'active',
      createdAt: new Date(),
      triggeredAt: null,
      notificationSent: false,
    };

    this.alerts.set(alert.id, alert);
    return alert;
  }

  /**
   * Check and trigger price alerts
   */
  checkPriceAlerts(cardId, currentPrice) {
    const triggered = [];

    this.alerts.forEach((alert, alertId) => {
      if (alert.cardId === cardId && alert.status === 'active' && !alert.triggeredAt) {
        let shouldTrigger = false;

        if (alert.alertType === 'price_above' && currentPrice >= alert.targetPrice) {
          shouldTrigger = true;
        } else if (alert.alertType === 'price_below' && currentPrice <= alert.targetPrice) {
          shouldTrigger = true;
        } else if (alert.alertType === 'price_change_percent') {
          const percentChange = ((currentPrice - alert.currentPrice) / alert.currentPrice) * 100;
          if (Math.abs(percentChange) >= alert.targetPrice) {
            shouldTrigger = true;
          }
        }

        if (shouldTrigger) {
          alert.triggeredAt = new Date();
          alert.notificationSent = true;
          triggered.push(this.formatAlert(alert));
          this.triggeredAlerts.push(alert);
        }
      }
    });

    return triggered;
  }

  /**
   * Check and trigger portfolio alerts
   */
  checkPortfolioAlerts(portfolioId, currentValue) {
    const triggered = [];

    this.alerts.forEach((alert, alertId) => {
      if (alert.portfolioId === portfolioId && alert.status === 'active' && !alert.triggeredAt) {
        let shouldTrigger = false;

        if (alert.alertType === 'portfolio_value_above' && currentValue >= alert.targetValue) {
          shouldTrigger = true;
        } else if (alert.alertType === 'portfolio_value_below' && currentValue <= alert.targetValue) {
          shouldTrigger = true;
        } else if (alert.alertType === 'portfolio_gain_loss') {
          const gainLoss = currentValue - alert.currentValue;
          if (Math.abs(gainLoss) >= alert.targetValue) {
            shouldTrigger = true;
          }
        }

        if (shouldTrigger) {
          alert.triggeredAt = new Date();
          alert.notificationSent = true;
          triggered.push(this.formatAlert(alert));
          this.triggeredAlerts.push(alert);
        }
      }
    });

    return triggered;
  }

  /**
   * Check and trigger market alerts
   */
  checkMarketAlerts(marketData) {
    const triggered = [];

    this.alerts.forEach((alert, alertId) => {
      if (alert.alertType.startsWith('market_') && alert.status === 'active' && !alert.triggeredAt) {
        let shouldTrigger = false;

        if (alert.alertType === 'market_crash' && marketData.percentChange <= alert.parameters.threshold) {
          shouldTrigger = true;
        } else if (alert.alertType === 'market_surge' && marketData.percentChange >= alert.parameters.threshold) {
          shouldTrigger = true;
        } else if (alert.alertType === 'volatility_high' && marketData.volatility >= alert.parameters.threshold) {
          shouldTrigger = true;
        } else if (alert.alertType === 'volume_spike' && marketData.volume >= alert.parameters.threshold) {
          shouldTrigger = true;
        }

        if (shouldTrigger) {
          alert.triggeredAt = new Date();
          alert.notificationSent = true;
          triggered.push(this.formatAlert(alert));
          this.triggeredAlerts.push(alert);
        }
      }
    });

    return triggered;
  }

  /**
   * Format alert for display
   */
  formatAlert(alert) {
    return {
      id: alert.id,
      userId: alert.userId,
      alertType: alert.alertType,
      status: alert.status,
      createdAt: alert.createdAt,
      triggeredAt: alert.triggeredAt,
      notificationSent: alert.notificationSent,
      cardId: alert.cardId,
      cardName: alert.cardName,
      portfolioId: alert.portfolioId,
      targetPrice: alert.targetPrice,
      targetValue: alert.targetValue,
      currentPrice: alert.currentPrice,
      currentValue: alert.currentValue,
    };
  }

  /**
   * Get alert by ID
   */
  getAlert(alertId) {
    const alert = this.alerts.get(alertId);
    return alert ? this.formatAlert(alert) : null;
  }

  /**
   * Get user alerts
   */
  getUserAlerts(userId, status = 'active') {
    return Array.from(this.alerts.values())
      .filter(a => a.userId === userId && a.status === status)
      .map(a => this.formatAlert(a));
  }

  /**
   * Get active alerts
   */
  getActiveAlerts(userId) {
    return this.getUserAlerts(userId, 'active');
  }

  /**
   * Get triggered alerts
   */
  getTriggeredAlerts(userId) {
    return this.getUserAlerts(userId, 'triggered');
  }

  /**
   * Dismiss alert
   */
  dismissAlert(alertId) {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.status = 'dismissed';
      return this.formatAlert(alert);
    }
    return null;
  }

  /**
   * Delete alert
   */
  deleteAlert(alertId) {
    return this.alerts.delete(alertId);
  }

  /**
   * Update alert
   */
  updateAlert(alertId, updates) {
    const alert = this.alerts.get(alertId);
    if (!alert) return null;

    Object.assign(alert, updates);
    return this.formatAlert(alert);
  }

  /**
   * Get alerts by card
   */
  getAlertsByCard(cardId) {
    return Array.from(this.alerts.values())
      .filter(a => a.cardId === cardId && a.status === 'active')
      .map(a => this.formatAlert(a));
  }

  /**
   * Get alerts by portfolio
   */
  getAlertsByPortfolio(portfolioId) {
    return Array.from(this.alerts.values())
      .filter(a => a.portfolioId === portfolioId && a.status === 'active')
      .map(a => this.formatAlert(a));
  }

  /**
   * Get alert statistics
   */
  getAlertStats(userId) {
    const userAlerts = Array.from(this.alerts.values()).filter(a => a.userId === userId);

    return {
      totalAlerts: userAlerts.length,
      activeAlerts: userAlerts.filter(a => a.status === 'active').length,
      triggeredAlerts: userAlerts.filter(a => a.status === 'triggered').length,
      dismissedAlerts: userAlerts.filter(a => a.status === 'dismissed').length,
      priceAlerts: userAlerts.filter(a => a.alertType.startsWith('price_')).length,
      portfolioAlerts: userAlerts.filter(a => a.alertType.startsWith('portfolio_')).length,
      marketAlerts: userAlerts.filter(a => a.alertType.startsWith('market_')).length,
    };
  }

  /**
   * Get recent triggered alerts
   */
  getRecentTriggeredAlerts(limit = 10) {
    return this.triggeredAlerts
      .sort((a, b) => b.triggeredAt - a.triggeredAt)
      .slice(0, limit)
      .map(a => this.formatAlert(a));
  }

  /**
   * Get alert history
   */
  getAlertHistory(userId, days = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.triggeredAlerts
      .filter(a => a.userId === userId && a.triggeredAt >= cutoffDate)
      .sort((a, b) => b.triggeredAt - a.triggeredAt)
      .map(a => this.formatAlert(a));
  }

  /**
   * Bulk create alerts
   */
  bulkCreateAlerts(userId, alertConfigs) {
    const created = [];

    alertConfigs.forEach(config => {
      let alert;

      if (config.type === 'price') {
        alert = this.createPriceAlert(
          userId,
          config.cardId,
          config.cardName,
          config.alertType,
          config.targetPrice,
          config.currentPrice
        );
      } else if (config.type === 'portfolio') {
        alert = this.createPortfolioAlert(
          userId,
          config.portfolioId,
          config.alertType,
          config.targetValue,
          config.currentValue
        );
      } else if (config.type === 'market') {
        alert = this.createMarketAlert(userId, config.alertType, config.parameters);
      }

      if (alert) {
        created.push(this.formatAlert(alert));
      }
    });

    return created;
  }

  /**
   * Export alert data
   */
  exportAlertData(userId) {
    return {
      exportedAt: new Date(),
      activeAlerts: this.getActiveAlerts(userId),
      triggeredAlerts: this.getTriggeredAlerts(userId),
      stats: this.getAlertStats(userId),
      history: this.getAlertHistory(userId, 365),
    };
  }

  /**
   * Clear old alerts
   */
  clearOldAlerts(daysOld = 90) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const keysToDelete = [];
    this.alerts.forEach((alert, key) => {
      if (alert.createdAt < cutoffDate && alert.status !== 'active') {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => this.alerts.delete(key));
    return keysToDelete.length;
  }
}

export default new InvestmentAlertService();
