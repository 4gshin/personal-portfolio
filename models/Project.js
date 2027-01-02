import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  coverName: String,
  coverData: { type: Buffer, select: false },
  category: { type: String, enum: ["Frontend", "Full-Stack"] },
  title: { type: String, required: true },
  description: { type: String, required: true },
  detailedDescription: { type: String }, // Modalda gÃ¶rÃ¼nÉ™cÉ™k uzun mÉ™tn
  stack: [{ type: String }], // MÉ™sÉ™lÉ™n: ["React", "Node.js"]
  type: { type: String }, // MÉ™sÉ™lÉ™n: "Full-Stack", "Frontend"
  githubLink: { type: String },
  liveLink: { type: String },
  featured: { type: Boolean, default: false }, // Ana sÉ™hifÉ™dÉ™ gÃ¶stÉ™rilsinmi?
  order: { type: Number, default: 0 }, // Ana sÉ™hifÉ™dÉ™ sÄ±ra (1 = birinci). 0/boÅŸ = sÄ±rasÄ±z, sona dÃ¼ÅŸÃ¼r.
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Project', projectSchema);