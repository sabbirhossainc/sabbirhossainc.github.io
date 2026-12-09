export const usePathname = () => "/";
export const useRouter = () => ({ push: (href: string) => console.info("navigate", href) });
