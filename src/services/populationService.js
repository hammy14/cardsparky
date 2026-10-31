/**
 * Population Service
 * Task 1220-1224: Grading population data integration
 */

import mysql from 'mysql2/promise';

class PopulationService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get PSA population data
   */
  async getPSAPopulation(cardName, year) {
    try {
      const connection = await this.pool.getConnection();

      const [data] = await connection.query(
        `SELECT * FROM psa_population 
         WHERE card_name = ? AND card_year = ?
         ORDER BY grade DESC`,
        [cardName, year]
      );

      connection.release();

      return data;
    } catch (error) {
      console.error('Error fetching PSA population:', error);
      throw error;
    }
  }

  /**
   * Get BGS population data
   */
  async getBGSPopulation(cardName, year) {
    try {
      const connection = await this.pool.getConnection();

      const [data] = await connection.query(
        `SELECT * FROM bgs_population 
         WHERE card_name = ? AND card_year = ?
         ORDER BY grade DESC`,
        [cardName, year]
      );

      connection.release();

      return data;
    } catch (error) {
      console.error('Error fetching BGS population:', error);
      throw error;
    }
  }

  /**
   * Get SGC population data
   */
  async getSGCPopulation(cardName, year) {
    try {
      const connection = await this.pool.getConnection();

      const [data] = await connection.query(
        `SELECT * FROM sgc_population 
         WHERE card_name = ? AND card_year = ?
         ORDER BY grade DESC`,
        [cardName, year]
      );

      connection.release();

      return data;
    } catch (error) {
      console.error('Error fetching SGC population:', error);
      throw error;
    }
  }

  /**
   * Get CGC population data
   */
  async getCGCPopulation(cardName, year) {
    try {
      const connection = await this.pool.getConnection();

      const [data] = await connection.query(
        `SELECT * FROM cgc_population 
         WHERE card_name = ? AND card_year = ?
         ORDER BY grade DESC`,
        [cardName, year]
      );

      connection.release();

      return data;
    } catch (error) {
      console.error('Error fetching CGC population:', error);
      throw error;
    }
  }

  /**
   * Get combined population report
   */
  async getCombinedPopulationReport(cardName, year) {
    try {
      const [psa, bgs, sgc, cgc] = await Promise.all([
        this.getPSAPopulation(cardName, year),
        this.getBGSPopulation(cardName, year),
        this.getSGCPopulation(cardName, year),
        this.getCGCPopulation(cardName, year)
      ]);

      return {
        cardName,
        year,
        psa: {
          data,
          totalGraded: data.reduce((sum, d) => sum + d.total_graded, 0)
        },
        bgs: {
          data,
          totalGraded: data.reduce((sum, d) => sum + d.total_graded, 0)
        },
        sgc: {
          data,
          totalGraded: data.reduce((sum, d) => sum + d.total_graded, 0)
        },
        cgc: {
          data,
          totalGraded: data.reduce((sum, d) => sum + d.total_graded, 0)
        }
      };
    } catch (error) {
      console.error('Error fetching combined population report:', error);
      throw error;
    }
  }

  /**
   * Get scarcity indicators
   */
  async getScarcityIndicators(cardName, year, grade) {
    try {
      const connection = await this.pool.getConnection();

      const [indicators] = await connection.query(
        `SELECT 
          'PSA' as grader,
          total_graded,
          CASE 
            WHEN total_graded < 10 THEN 'Extremely Rare'
            WHEN total_graded < 50 THEN 'Very Rare'
            WHEN total_graded < 100 THEN 'Rare'
            WHEN total_graded < 500 THEN 'Uncommon'
            ELSE 'Common'
          END as scarcity
         FROM psa_population 
         WHERE card_name = ? AND card_year = ? AND grade = ?
         UNION ALL
         SELECT 
          'BGS' as grader,
          total_graded,
          CASE 
            WHEN total_graded < 10 THEN 'Extremely Rare'
            WHEN total_graded < 50 THEN 'Very Rare'
            WHEN total_graded < 100 THEN 'Rare'
            WHEN total_graded < 500 THEN 'Uncommon'
            ELSE 'Common'
          END as scarcity
         FROM bgs_population 
         WHERE card_name = ? AND card_year = ? AND grade = ?
         UNION ALL
         SELECT 
          'SGC' as grader,
          total_graded,
          CASE 
            WHEN total_graded < 10 THEN 'Extremely Rare'
            WHEN total_graded < 50 THEN 'Very Rare'
            WHEN total_graded < 100 THEN 'Rare'
            WHEN total_graded < 500 THEN 'Uncommon'
            ELSE 'Common'
          END as scarcity
         FROM sgc_population 
         WHERE card_name = ? AND card_year = ? AND grade = ?
         UNION ALL
         SELECT 
          'CGC' as grader,
          total_graded,
          CASE 
            WHEN total_graded < 10 THEN 'Extremely Rare'
            WHEN total_graded < 50 THEN 'Very Rare'
            WHEN total_graded < 100 THEN 'Rare'
            WHEN total_graded < 500 THEN 'Uncommon'
            ELSE 'Common'
          END as scarcity
         FROM cgc_population 
         WHERE card_name = ? AND card_year = ? AND grade = ?`,
        [cardName, year, grade, cardName, year, grade, cardName, year, grade, cardName, year, grade]
      );

      connection.release();

      return indicators;
    } catch (error) {
      console.error('Error fetching scarcity indicators:', error);
      throw error;
    }
  }
}

export default PopulationService;
