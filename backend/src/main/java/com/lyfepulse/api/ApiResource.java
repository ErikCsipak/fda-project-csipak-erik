package com.lyfepulse.api;

import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;

import java.util.List;

@Path("/api")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ApiResource {
    @Inject
    AppService service;

    @POST
    @Transactional
    @Path("/auth/register")
    public AuthResponse register(Credentials body) {
        return service.register(body);
    }

    @POST
    @Transactional
    @Path("/auth/login")
    public AuthResponse login(Credentials body) {
        return service.login(body);
    }

    @GET
    @Transactional
    @Path("/recommendations")
    public List<Recommendation> recommendations() {
        return service.recommendations();
    }

    @GET
    @Transactional
    @Path("/tests")
    public List<TestSummary> tests(@HeaderParam("Authorization") String auth) {
        return service.list(service.userId(auth));
    }

    @GET
    @Transactional
    @Path("/tests/{id}")
    public TestSummary test(@HeaderParam("Authorization") String auth, @PathParam("id") Long id) {
        return service.get(service.userId(auth), id);
    }

    @POST
    @Transactional
    @Path("/tests")
    public TestSummary create(@HeaderParam("Authorization") String auth, TestInput body) {
        return service.save(service.userId(auth), body);
    }

    @PUT
    @Transactional
    @Path("/tests/{id}")
    public TestSummary update(@HeaderParam("Authorization") String auth, @PathParam("id") Long id, TestInput body) {
        return service.update(service.userId(auth), id, body);
    }

    @DELETE
    @Transactional
    @Path("/tests/{id}")
    public void delete(@HeaderParam("Authorization") String auth, @PathParam("id") Long id) {
        service.delete(service.userId(auth), id);
    }
}
