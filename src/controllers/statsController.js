import Candidate from '../models/Candidate.js';
import Upload from '../models/Upload.js';

/**
 * Get system statistics
 */
export async function getStats(req, res, next) {
  try {
    // Total counts
    const totalCandidates = await Candidate.countDocuments();
    const totalUploads = await Upload.countDocuments();

    // Parse stats
    const parseStats = {
      success: await Upload.countDocuments({ parseStatus: 'success' }),
      partial: await Upload.countDocuments({ parseStatus: 'partial' }),
      failed: await Upload.countDocuments({ parseStatus: 'failed' })
    };

    // Field coverage
    const fieldCoverage = {};
    const fields = [
      'fullName', 'email', 'phone', 'yearsOfExperience',
      'primaryRole', 'skills', 'languages', 'certifications', 'location'
    ];

    for (const field of fields) {
      let query = {};
      
      if (['skills', 'languages', 'certifications'].includes(field)) {
        // Array fields
        query[field] = { $exists: true, $ne: [] };
      } else {
        // Other fields
        query[field] = { $exists: true, $ne: null };
      }

      const count = await Candidate.countDocuments(query);
      
      fieldCoverage[field] = {
        count,
        percentage: totalCandidates > 0 ? Math.round((count / totalCandidates) * 100) : 0
      };
    }

    res.json({
      success: true,
      data: {
        totalCandidates,
        totalUploads,
        parseStats,
        fieldCoverage,
        lastUpdated: new Date().toISOString()
      }
    });

  } catch (error) {
    next(error);
  }
}
