import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
	id: text("id").primaryKey(),
	email: text("email").notNull().unique(),
	name: text("name"),
	createdAt: integer("created_at", { mode: "number" }).notNull(),
});

export const reviews = sqliteTable("reviews", {
	id: text("id").primaryKey(),
	userId: text("user_id").notNull(),
	language: text("language").notNull(),
	codeSnippet: text("code_snippet").notNull(),
	modelUsed: text("model_used").notNull(),
	result: text("result").notNull(),
	createdAt: integer("created_at", { mode: "number" }).notNull(),
});
