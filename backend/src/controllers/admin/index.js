// Modified for BlockNest Store — Stage 1, owner and customer access.
// Nginx checks this endpoint before returning any owner page.
export function access(req,res) {
  res.sendStatus(204);
}
