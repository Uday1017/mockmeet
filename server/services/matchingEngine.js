const User = require("../models/User");
const Match = require("../models/Match");

// ── How much of B's wants does A's offers satisfy? ──
function skillOverlap(skillsOffered, skillsWanted) {
  if (!skillsWanted.length) return 0;
  const matched = skillsOffered.filter((s) =>
    skillsWanted.map((w) => w.toLowerCase()).includes(s.toLowerCase()),
  );
  return (matched.length / skillsWanted.length) * 100;
}

// ── Core scoring function ──
function calculateMatchScore(userA, userB) {
  // How much A can teach B
  const aTeachesB = skillOverlap(userA.skillsOffered, userB.skillsWanted);

  // How much B can teach A
  const bTeachesA = skillOverlap(userB.skillsOffered, userA.skillsWanted);

  // If both have skills, use geometric mean for mutual benefit
  // If one or both have no skills, use arithmetic mean
  let mutualScore;
  if (aTeachesB > 0 && bTeachesA > 0) {
    mutualScore = Math.sqrt(aTeachesB * bTeachesA);
  } else {
    mutualScore = (aTeachesB + bTeachesA) / 2;
  }

  // Bonus: same target role = more relevant interview practice
  const sharedRoles = userA.targetRoles.filter((r) =>
    userB.targetRoles.map((t) => t.toLowerCase()).includes(r.toLowerCase()),
  );
  const roleBonus = sharedRoles.length > 0 ? 15 : 0;

  // Bonus: same city = option for in-person sessions
  const cityBonus =
    userA.city &&
    userB.city &&
    userA.city.toLowerCase() === userB.city.toLowerCase()
      ? 5
      : 0;

  // Reputation factor — highly rated users rank higher
  const repFactor = ((userB.reputationScore || 5) / 5) * 10;

  // Base score for all users (so even 0% skill match shows some score)
  const baseScore = 5;

  const finalScore = Math.min(
    100,
    baseScore + mutualScore + roleBonus + cityBonus + repFactor,
  );

  return {
    score: Math.round(finalScore),
    aTeachesB: Math.round(aTeachesB),
    bTeachesA: Math.round(bTeachesA),
  };
}

// ── Simple In-Memory Match Cache (TTL 60s) ──
const matchCache = new Map();
const CACHE_TTL_MS = 60 * 1000;

function getCachedMatches(key) {
  const cached = matchCache.get(key);
  if (!cached) return null;
  if (Date.now() - cached.timestamp > CACHE_TTL_MS) {
    matchCache.delete(key);
    return null;
  }
  return cached.data;
}

function setCachedMatches(key, data) {
  // Prevent memory bloat by capping cache size at 500 users
  if (matchCache.size > 500) {
    const firstKey = matchCache.keys().next().value;
    matchCache.delete(firstKey);
  }
  matchCache.set(key, { data, timestamp: Date.now() });
}

// ── Get ranked matches for a user ──
async function getRankedMatches(userId, page = 1, limit = 20) {
  const user = await User.findById(userId).select(
    "skillsOffered skillsWanted targetRoles city reputationScore updatedAt",
  );

  if (!user) {
    return {
      matches: [],
      message: "User not found",
    };
  }

  const cacheKey = `${userId}:${user.updatedAt ? user.updatedAt.getTime() : "0"}`;
  let scored = getCachedMatches(cacheKey);

  if (!scored) {
    // 1. Build targeted candidate query using MongoDB indexes
    const orConditions = [];

    // Match candidates who offer what this user wants
    if (user.skillsWanted && user.skillsWanted.length > 0) {
      orConditions.push({
        skillsOffered: {
          $in: user.skillsWanted.map(
            (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
          ),
        },
      });
    }

    // Match candidates who want what this user offers
    if (user.skillsOffered && user.skillsOffered.length > 0) {
      orConditions.push({
        skillsWanted: {
          $in: user.skillsOffered.map(
            (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
          ),
        },
      });
    }

    // Match candidates sharing same target role
    if (user.targetRoles && user.targetRoles.length > 0) {
      orConditions.push({
        targetRoles: {
          $in: user.targetRoles.map(
            (r) => new RegExp(`^${r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
          ),
        },
      });
    }

    // Match candidates in the same city
    if (user.city) {
      orConditions.push({
        city: new RegExp(`^${user.city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
      });
    }

    const query = {
      _id: { $ne: userId },
    };

    if (orConditions.length > 0) {
      query.$or = orConditions;
    }

    // 2. Fetch targeted candidates with projection (only required fields)
    const projection =
      "name email avatar bio college city targetRoles skillsOffered skillsWanted credits reputationScore totalSessionsGiven totalSessionsTaken lastActive";

    let candidates = await User.find(query)
      .select(projection)
      .limit(200)
      .lean();

    // 3. Fallback: if targeted matches are few (< 10), broaden search with top active users
    if (candidates.length < 10) {
      const existingIds = candidates.map((c) => c._id);
      const fallbackCandidates = await User.find({
        _id: { $nin: [...existingIds, userId] },
      })
        .select(projection)
        .sort({ reputationScore: -1, lastActive: -1 })
        .limit(30)
        .lean();

      candidates = candidates.concat(fallbackCandidates);
    }

    // 4. Score and sort candidates
    scored = candidates
      .map((candidate) => {
        const { score, aTeachesB, bTeachesA } = calculateMatchScore(
          user,
          candidate,
        );
        return { user: candidate, score, aTeachesB, bTeachesA };
      })
      .sort((a, b) => b.score - a.score);

    // Save to cache
    setCachedMatches(cacheKey, scored);
  }

  // 5. Paginate in-memory from the ranked slice
  const total = scored.length;
  const paginated = scored.slice((page - 1) * limit, page * limit);

  return {
    matches: paginated,
    total,
    page,
    pages: Math.ceil(total / limit),
  };
}

module.exports = { getRankedMatches, calculateMatchScore };
