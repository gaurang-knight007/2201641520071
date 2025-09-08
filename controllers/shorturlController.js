const { isValidUrl } = require('../utils/urlValidator');
const { genRandom, isValidCustomShortcode } = require('../utils/shortcodeGen');
const db = require('../models/db');
const { log } = require('../middleware/logger');

const DEFAULT_VALIDITY_MINUTES = Number(process.env.DEFAULT_VALIDITY_MINUTES || 30);
const BASE_URL = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

function isoNowPlusMinutes(mins) {
  return new Date(Date.now() + mins * 60000).toISOString();
}

async function createShortUrl(req, res, next) {
  try {
    const { url, validity, shortcode } = req.body;

    if (!url || !isValidUrl(url)) {
      const err = new Error('Invalid or missing "url" field. Provide a valid http(s) URL.');
      err.status = 400;
      return next(err);
    }

    const validityMinutes = Number.isInteger(validity) ? validity : DEFAULT_VALIDITY_MINUTES;
    if (!Number.isInteger(validityMinutes) || validityMinutes <= 0) {
      const err = new Error('"validity" must be an integer representing minutes and > 0');
      err.status = 400;
      return next(err);
    }

    let chosenCode = null;
    if (shortcode) {
      if (!isValidCustomShortcode(shortcode)) {
        const err = new Error('Provided "shortcode" is invalid. Must be 4-20 chars alphanumeric, - or _.');
        err.status = 400;
        return next(err);
      }
      const existing = db.findByShortcode(shortcode);
      if (existing) {
        const err = new Error('Provided shortcode already in use.');
        err.status = 409;
        return next(err);
      }
      chosenCode = shortcode;
    } else {
      const length = Number(process.env.DEFAULT_SHORTCODE_LENGTH) || 6;
      let tries = 0;
      do {
        chosenCode = genRandom(length);
        tries++;
        if (tries > 10) {
          chosenCode = genRandom(length + 1);
        }
      } while (db.findByShortcode(chosenCode));
    }

    const record = {
      shortcode: chosenCode,
      url,
      createdAt: new Date().toISOString(),
      expiresAt: isoNowPlusMinutes(validityMinutes),
      clicks: [],
      createdBy: null
    };

    db.insertShorturl(record);
    log('backend', 'info', 'controller', `Created shorturl ${chosenCode} -> ${url}`).catch(e => {
      console.error('Log error:', e.message);
    });

    return res.status(201).json({
      shortLink: `${BASE_URL}/${chosenCode}`,
      expiry: record.expiresAt
    });
  } catch (err) {
    next(err);
  }
}

async function getShortUrlStats(req, res, next) {
  try {
    const code = req.params.shortcode;
    const rec = db.findByShortcode(code);
    if (!rec) {
      const err = new Error('Shortcode not found');
      err.status = 404;
      return next(err);
    }

    const totalClicks = rec.clicks.length;
    const stats = {
      shortcode: rec.shortcode,
      originalUrl: rec.url,
      createdAt: rec.createdAt,
      expiry: rec.expiresAt,
      totalClicks,
      clicks: rec.clicks
    };
    log('backend', 'info', 'controller', `Stats requested for ${code}`).catch(e => console.error('Log err', e.message));

    return res.json(stats);
  } catch (err) {
    next(err);
  }
}

async function handleRedirect(req, res, next) {
  try {
    const code = req.params.shortcode;
    const rec = db.findByShortcode(code);
    if (!rec) {
      const err = new Error('Shortcode not found');
      err.status = 404;
      return next(err);
    }

    const now = new Date();
    const expiry = new Date(rec.expiresAt);
    if (now > expiry) {
      log('backend', 'warn', 'handler', `Expired shortcode accessed: ${code}`).catch(() => {});
      const err = new Error('Short link has expired');
      err.status = 410;
      return next(err);
    }

    const click = {
      ts: new Date().toISOString(),
      referer: req.get('referer') || null,
      ip: req.ip || req.connection?.remoteAddress || null,
      country: req.get('x-country') || null
    };

    rec.clicks.push(click);
    db.updateShorturl(code, { clicks: rec.clicks });

    log('backend', 'info', 'handler', `Redirecting ${code} to ${rec.url} from ${click.ip}`).catch(() => {});

    return res.redirect(302, rec.url);
  } catch (err) {
    next(err);
  }
}

module.exports = { createShortUrl, getShortUrlStats, handleRedirect };
