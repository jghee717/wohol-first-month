import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // og 이미지 폰트를 서버 함수 묶음에 넣는다
  outputFileTracingIncludes: { "/**": ["./assets/*.ttf"] },
};

export default nextConfig;
