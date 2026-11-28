package com.ulearn.compilations.api;

import java.util.UUID;

/** Published when a Compilation moves between private and shared; listeners may revoke links. */
public record CompilationVisibilityChanged(UUID compilationId, boolean shared) {}
