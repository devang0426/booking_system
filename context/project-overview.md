# Event Ticket Booking System

## Overview

A full-stack web app where people find upcoming events and book tickets.
Users sign up, browse and search events, book tickets, and cancel bookings
before the event starts. Admins create, edit and delete events, and add
seats.

It is the Incubyte TDD kata. How it is built matters as much as what it
does:

- tests first
- clean code
- small commits
- open about how AI was used

## Goals

1. Every business rule in the kata has a test that was written before the
   code, and the commit history shows red, green, refactor.
2. Seat counts are always correct. A booking or cancellation either fully
   happens or doesn't happen at all.
3. Both the backend and the frontend are live on Vercel.
4. A new reader can set up and run the project from the README alone.

## Users and Roles

| Role | Can do |
| ---- | ------ |
| **User** | Register, log in, browse and search events, book tickets, see own bookings, cancel own bookings |
| **Admin** | Everything a user can, plus add, edit and delete events, and add seats |

- Everyone who registers is a **user**.
- Admins are created by the seed script. No API makes someone an admin.

## Core User Flow

1. A visitor registers or logs in.
2. They land on the events dashboard, which lists upcoming events.
3. They search or filter by name, venue, category, date range or price
   range.
4. They pick an event, choose how many tickets, and book.
5. Seats available go down by that number. The booking shows on
   **My Bookings**.
6. Before the event starts, they can cancel. The seats go back.
7. An admin adds an event, edits it, adds seats, or deletes it.

## Features

### Auth

- Register with name, email and password.
- Log in with email and password, and get a JWT back.
- Every event and booking endpoint needs a valid token.

### Events

- Each event has:
  - a unique ID
  - a unique event code
  - name, venue and category (concert, conference, sports or theatre)
  - date and time
  - ticket price
  - seats available
- Anyone logged in can list upcoming events and search them.
- Admins can create, update and delete events.
- An event code can't be reused. A duplicate is rejected with a clear
  error.

### Bookings

- Book 1 or more tickets, up to the seats available.
- An event that has already started can't be booked.
- Each booking stores:
  - the user and the event
  - the number of tickets
  - the total price (ticket price at booking time × tickets)
  - when it was booked
  - its status: `confirmed` or `cancelled`
- Only the person who made a booking can cancel it, only before the event
  starts, and only once. Cancelling returns the tickets to the seats
  available.
- Admins can add seats to an event.

### Frontend

- A single-page app built with React, Tailwind, HTML5 and CSS3.
- Register and login forms.
- An events dashboard with search and filters.
- A **Book** button with a ticket count. It is disabled when the event is
  sold out or has started.
- A **My Bookings** page, with **Cancel** on bookings that can still be
  cancelled.
- Admin screens to add, edit and delete events, and to add seats.
- Responsive and pleasant to use, on both phone and desktop.

## Scope

### In Scope

- Everything listed under Features.
- Seed script with one admin, one user and sample events.
- Deploying both apps on Vercel.
- README with setup steps, screenshots, test report and "My AI Usage".
- A `prompts/` folder with the raw AI chat history.

### Out of Scope

- Payments. A booking is confirmed straight away.
- Emails, tickets as PDF, QR codes.
- Seat maps or picking specific seats.
- Password reset and email verification.
- Refresh tokens. A token expires and the user logs in again.
- More than one admin level.

## Success Criteria

1. A new user can register, log in, book 2 tickets, and see seats
   available drop by 2.
2. Booking 0, a fraction, a negative number, or more than the seats
   available is rejected with a clear message, and seats don't change.
3. Booking an event that has already started is rejected.
4. Cancelling returns the seats. Cancelling again is rejected. Another
   user can't cancel it.
5. A duplicate event code is rejected on both create and update.
6. A user who isn't an admin gets `403` on every admin endpoint.
7. The whole test suite passes, and the live URLs work.
