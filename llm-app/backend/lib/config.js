// 姓名：张耀夫 日期：2026-11-12 功能名称：统一读取 .env 配置
const zyf_path = require("path");
require("dotenv").config({ path: zyf_path.join(__dirname, "..", ".env") });

const zyf_config = {
    zyf_port: Number(process.env.PORT) || 8903,
    zyf_llmBaseUrl: process.env.LLM_BASE_URL || "https://api.siliconflow.cn/v1",
    zyf_llmApiKey: process.env.LLM_API_KEY || "",
    zyf_llmModel: process.env.LLM_MODEL || "deepseek-ai/DeepSeek-V4-Flash",
    zyf_embedModel: process.env.LLM_EMBED_MODEL || "BAAI/bge-m3",
    zyf_ocrModel: process.env.OCR_MODEL || "deepseek-ai/DeepSeek-OCR",
    zyf_asrModel: process.env.ASR_MODEL || "Qwen/Qwen3-ASR-1.7B",
    zyf_db: {
        host: process.env.DB_HOST || "127.0.0.1",
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "zyf_llm_app",
        charset: "utf8mb4"
    }
};

module.exports = zyf_config;
