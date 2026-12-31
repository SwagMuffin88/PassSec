# PassSec

Typescriptil ja Vue'l põhinev lihtne krüpteerimist kasutav paroolihaldur.

Projektitahvel: https://github.com/users/Gert07/projects/1/views/1?layout=table

## Arendajad

Martin Gert Puura ja Katri Lotamõis.

## Backendi käivitamine
Projekti juurkaustas:
```
npm run build --workspace=backend
SYNC=FALSE npm start --workspace=backend
```
Backend API hakkab jooksma aadressil http://localhost:8080.

API otspunkte saab testida Swagger UI-s aadressil http://localhost:8080/docs/.

## Frontendi käivitamine
Projekti juurkaustast:
```
npm i
npm run dev
```
Frontend on nähtav aadressil http://localhost:5173.

## Testandmed
**Tavakasutaja:**

Email: user-seed@example.com </br>
Parool: user123

**Admin:**

Email: admin-seed@example.com </br>
Parool: admin123


## ERD
![alt text](docs/ERD.png)
