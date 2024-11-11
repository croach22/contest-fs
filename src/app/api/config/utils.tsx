export function encodeParameters(
    baseUrl: string,
    params: Record<string, string>
  ): string {
    const url = new URL(baseUrl);
  
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
  
    return url.toString();
  }