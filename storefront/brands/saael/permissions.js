// Only server-issued claims can grant website publishing/upload access.
export function canManageSaael(identity) {
 var claims = identity && identity.claims;
 if (!identity || !identity.uid || !claims) return false;
 if (claims.saaelStudio === true) return true;
 if (['superadmin', 'super_admin'].includes(claims.role)) return true;
 return claims.companyId === 'saael-s' && ['admin', 'owner', 'manager', 'marketing'].includes(claims.role);
}
