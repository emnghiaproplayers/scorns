/** /dev/* pages exist only on demo deployments. */
export const isDemoMode = () => process.env.DEMO_MODE === 'true';
