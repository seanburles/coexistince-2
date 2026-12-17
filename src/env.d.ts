declare namespace App {
  interface Locals {
    /** whoever is signed in to the dashboard, on a page or an address behind its door */
    maker?: import('./server/auth').Maker;
  }
}
