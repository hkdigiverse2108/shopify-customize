import { generateFragment, oembed, validateCode } from '../../helper/index.js';

export function validateSource(req, res) {
  res.json(validateCode(req.body));
}

export function aiStatus(req, res) {
  res.json({enabled:!!req.app.locals.config.aiKey});
}

export async function generate(req, res) {
  res.json(await generateFragment(req.app.locals.config,req.body.prompt));
}

export async function embed(req, res) {
  res.json(await oembed(req.body));
}
