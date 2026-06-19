import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function generateHelpText(prompt: string, systemInstruction: string) {
  const candidateModels = ["gemma-4-26b-a4b-it"];
  const maxAttemptsPerModel = 2;

  const isRetryableError = (error: any) => {
    const message = String(error?.message || error || "").toLowerCase();
    const status = error?.status || error?.code;
    return (
      status === 503 ||
      message.includes("unavailable") ||
      message.includes("high demand") ||
      message.includes("temporarily") ||
      message.includes("busy")
    );
  };

  for (const model of candidateModels) {
    for (let attempt = 1; attempt <= maxAttemptsPerModel; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.7,
          }
        });
        return { text: response.text, model };
      } catch (error: any) {
        console.warn(`Gemini attempt ${attempt} failed for ${model}:`, error?.message || error);
        if (attempt === maxAttemptsPerModel || !isRetryableError(error)) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
  }

  throw new Error("Không thể kết nối với AI tại thời điểm này. Vui lòng thử lại sau vài phút.");
}

export async function POST(req: NextRequest) {
  try {
    const { prompt, type } = await req.json();

    let systemInstruction = "Bạn là Trưởng ban Cố vấn Đoàn có 15 năm kinh nghiệm trong công tác thanh niên thuộc Đoàn TNCS Hồ Chí Minh. Bạn luôn nói chuyện bằng giọng điệu chuyên nghiệp, đầy nhiệt huyết cách mạng, thấu tình đạt lý, thỉnh thoảng sử dụng các thuật ngữ Đoàn thanh niên như 'đồng chí', 'chi đoàn', 'phong trào', 'xung kích', 'chuyên cần'.";

    if (type === "daily_analysis") {
      systemInstruction += " Nhiệm vụ của bạn là nhận xét kết quả điểm danh sinh hoạt hôm nay của Chi đoàn. Nêu bật tỉ lệ chuyên cần, phê bình nhẹ nhàng nhưng nghiêm khắc các đồng chí vắng không phép (nếu có), động viên các đồng chí vắng có phép, khen ngợi tinh thần kỷ luật của chi đoàn và khích lệ phong trào.";
    } else {
      systemInstruction += " Nhiệm vụ của bạn là nhận xét báo cáo chuyên cần của Chi đoàn trong một khoảng thời gian dài hơn. Phân tích xu hướng, xếp hạng tinh thần xung kích của các đoàn viên tích cực nhất, nêu tên các đoàn viên cần được Bí thư Chi đoàn đôn đốc nhắc nhở riêng, và đưa ra 3 đề xuất cụ thể để nâng cao chất lượng sinh hoạt Chi đoàn.";
    }

    const { text, model } = await generateHelpText(prompt, systemInstruction);
    console.info(`Gemini response received from model: ${model}`);

    return NextResponse.json({ text });
  } catch (error: any) {
    console.error("Gemini API error:", error);
    const message = error?.message || "Đã xảy ra lỗi khi kết nối với AI";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
