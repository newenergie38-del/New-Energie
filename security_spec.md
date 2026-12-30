# Spécification de sécurité — Promotions New Énergie

## 1. Invariants de données
1. **Lecture publique contrôlée** : seules les promotions ayant `active == true` peuvent être lues par des visiteurs non authentifiés. Les promotions inactives ou brouillons sont strictement réservées aux administrateurs vérifiés.
2. **Écriture strictement réservée aux administrateurs vérifiés** : la création, la modification et la suppression dans `/promotions/{promotionId}` exigent `request.auth != null`, `request.auth.token.email_verified == true` et une identité administrateur (`newenergie38@gmail.com` ou présence dans `/admins/{uid}`).
3. **Intégrité du schéma et des horodatages** : chaque document `/promotions/{promotionId}` respecte strictement les clés autorisées (`hasAll` + `hasOnly`), les types, les bornes de longueur, le format d'URL `https://`, le format de date `YYYY-MM-DD`, et `request.time` pour `createdAt`/`updatedAt`.
4. **Immuabilité de l'auteur et de la date de création** : `createdBy` et `createdAt` ne peuvent jamais être modifiés après création.
5. **Protection contre l'auto-élévation de privilège** : la collection `/admins/{uid}` interdit toute écriture client (`create`, `update`, `delete: false`) et limite la lecture à son propre identifiant (`request.auth.uid == uid`).
6. **Protection des fichiers uploadés (`storage.rules`)** : seuls les formats image (`jpeg`, `png`, `webp`, `gif`, max 10 Mo) et vidéo (`mp4`, `webm`, `quicktime`, max 100 Mo) envoyés par un administrateur vérifié sont acceptés sous `/promotions/{fileName}`.

## 2. Les 12 scénarios bloqués (« Dirty Dozen »)
1. **Visiteur anonyme créant une promotion** → `PERMISSION_DENIED`.
2. **Utilisateur authentifié non-admin supprimant une promotion** → `PERMISSION_DENIED`.
3. **Email admin non vérifié (`email_verified: false`) créant une promotion** → `PERMISSION_DENIED`.
4. **Champ fantôme (« shadow field » `isFeatured: true`) lors d'un `create`** → `PERMISSION_DENIED`.
5. **Falsification de `createdBy` (UID d'un autre utilisateur)** → `PERMISSION_DENIED`.
6. **URL non sécurisée (`javascript:alert(1)` ou `http://...`) dans `mediaUrl`** → `PERMISSION_DENIED`.
7. **Chaîne surdimensionnée (`description` > 600 caractères)** → `PERMISSION_DENIED`.
8. **Type de média invalide (`mediaType: "audio"`)** → `PERMISSION_DENIED`.
9. **Format de date de fin invalide (`endDate: "31/12/2026"`)** → `PERMISSION_DENIED`.
10. **Horodatage client falsifié (`createdAt != request.time`)** → `PERMISSION_DENIED`.
11. **Modification de `createdAt` ou `createdBy` lors d'un `update`** → `PERMISSION_DENIED`.
12. **Auto-inscription dans `/admins/{uid}`** → `PERMISSION_DENIED`.
