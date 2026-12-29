// Modified for BlockNest Store — Stage 1, owner and customer access.
export const profile = user => ({ id: String(user._id), name: user.name, email: user.email, role: user.role === "owner" ? "owner" : "customer" });
