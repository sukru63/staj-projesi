// src/Navbar.js
import React, { useState } from "react";
import {
  AppBar, Toolbar, Typography, Stack, Button, Container,
  IconButton, Drawer, List, ListItemButton, ListItemText, Box
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import StoreIcon from "@mui/icons-material/Store";
import { NavLink, useLocation } from "react-router-dom";

const linkSx = {
  "&.active": { borderBottom: "2px solid #fff" },
  color: "#fff",
  textTransform: "none",
  whiteSpace: "nowrap",     // taşma/alt satıra inme olmasın
};

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  const items = [
    { to: "/products", label: "Ürünler" },
    { to: "/customers", label: "Müşteriler" },
    { to: "/orders", label: "Siparişler" },
  ];

  return (
    <AppBar position="fixed" color="primary" elevation={1}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 2 }}>
          {/* Sol: Logo + Başlık */}
          <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0, flexShrink: 1 }}>
            <StoreIcon sx={{ mr: 0.5 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }} noWrap>
              Alataş Panel
            </Typography>
          </Stack>

          {/* Spacer */}
          <Box sx={{ flexGrow: 1 }} />

          {/* md ve üstü: butonlar sağda */}
          <Stack
            direction="row"
            spacing={1}
            sx={{ display: { xs: "none", md: "flex" }, flexWrap: "nowrap" }}
          >
            {items.map((it) => (
              <Button key={it.to} component={NavLink} to={it.to} sx={linkSx}>
                {it.label}
              </Button>
            ))}
          </Stack>

          {/* xs-sm: hamburger */}
          <IconButton
            edge="end"
            color="inherit"
            sx={{ display: { xs: "inline-flex", md: "none" } }}
            onClick={() => setOpen(true)}
            aria-label="Menüyü aç"
          >
            <MenuIcon />
          </IconButton>

          <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
            <Box sx={{ width: 260 }} role="presentation" onClick={() => setOpen(false)}>
              <List>
                {items.map((it) => (
                  <ListItemButton
                    key={it.to}
                    component={NavLink}
                    to={it.to}
                    selected={pathname === it.to}
                  >
                    <ListItemText primary={it.label} />
                  </ListItemButton>
                ))}
              </List>
            </Box>
          </Drawer>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
