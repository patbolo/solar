# Reverse proxy

By using ngrok, requests to ie https://94d5-202-137-243-119.ngrok-free.app are forwarded to http://localhost:3033
This url changes each time ngrok is launched though, so it must be updated in the oauth flow too

jean@LOQ-15IRX9:~/code/nmpf/datamgmt/backend$ ngrok http 3033

https://developer.tesla.com/en_NZ/dashboard/app-details/f099eaf7-889f-484f-8727-db1f22441954/edit-client

# API

nvm use v22 && CORS_ORIGIN=http://localhost:36607 npm run start:dev



